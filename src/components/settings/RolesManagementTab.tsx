import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useRoles } from "@/hooks/useRoles";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Shield, Building2, Edit, Info, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface UserWithRoles {
  id: string;
  email: string;
  full_name: string;
  systemRoles: string[];
  orgMembership: {
    organization_id: string;
    organization_name: string;
    role: string;
  } | null;
}

// Sistema: apenas admin e donor
const SYSTEM_ROLES = [
  { value: "admin", label: "Administrador", description: "Super-admin com acesso global ao sistema" },
  { value: "donor", label: "Doador", description: "Acesso às suas doações, perfil e recompensas" },
];

// Organização: admin, manager, technician
const ORG_ROLES = [
  { value: "admin", label: "Admin Org", description: "Gestão de membros e configurações da organização" },
  { value: "manager", label: "Gestor", description: "Aprovações, campanhas e analytics da organização" },
  { value: "technician", label: "Técnico", description: "Operações diárias: registar doações e gerir stock" },
];

export function RolesManagementTab() {
  const { isAdmin, loading: rolesLoading } = useRoles();
  const [users, setUsers] = useState<UserWithRoles[]>([]);
  const [organizations, setOrganizations] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserWithRoles | null>(null);
  const [editFormData, setEditFormData] = useState({
    systemRoles: { admin: false, donor: false },
    orgId: "",
    orgRole: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      fetchData();
    }
  }, [isAdmin]);

  // SECURITY: Only system admins can access this tab
  if (!rolesLoading && !isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <AlertTriangle className="h-12 w-12 text-destructive" />
        <div className="text-center">
          <p className="text-lg font-medium">Acesso Restrito</p>
          <p className="text-muted-foreground">Apenas administradores do sistema podem gerir roles globais.</p>
        </div>
      </div>
    );
  }

  const fetchData = async () => {
    try {
      // Fetch users with roles
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, email, full_name, deleted_at")
        .is("deleted_at", null)
        .order("full_name");

      if (profilesError) throw profilesError;

      // Fetch system roles
      const { data: rolesData, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id, role");

      if (rolesError) throw rolesError;

      // Fetch org memberships with org names
      const { data: membersData, error: membersError } = await supabase
        .from("organization_members")
        .select("user_id, organization_id, role, organizations(name)");

      if (membersError) throw membersError;

      // Fetch organizations for edit dialog
      const { data: orgsData, error: orgsError } = await supabase
        .from("organizations")
        .select("id, name")
        .eq("is_active", true)
        .order("name");

      if (orgsError) throw orgsError;
      setOrganizations(orgsData || []);

      // Build user list with roles
      const usersWithRoles: UserWithRoles[] = (profiles || []).map((profile) => {
        const systemRoles = rolesData
          ?.filter((r) => r.user_id === profile.id)
          .map((r) => r.role) || [];

        const membership = membersData?.find((m) => m.user_id === profile.id);
        
        return {
          id: profile.id,
          email: profile.email,
          full_name: profile.full_name,
          systemRoles,
          orgMembership: membership
            ? {
                organization_id: membership.organization_id,
                organization_name: (membership.organizations as any)?.name || "Organização",
                role: membership.role,
              }
            : null,
        };
      });

      setUsers(usersWithRoles);
    } catch (error: any) {
      console.error("Error fetching roles data:", error);
      toast.error("Erro ao carregar dados de roles");
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase());

    if (filterRole === "all") return matchesSearch;
    if (filterRole === "no_role") return matchesSearch && user.systemRoles.length === 0;
    if (filterRole === "org_technician") return matchesSearch && (user.orgMembership?.role === "technician" || user.orgMembership?.role === "staff");
    return matchesSearch && user.systemRoles.includes(filterRole);
  });

  const handleEditClick = (user: UserWithRoles) => {
    setSelectedUser(user);
    // Map 'staff' to 'technician' for display
    const orgRole = user.orgMembership?.role === "staff" ? "technician" : user.orgMembership?.role || "";
    setEditFormData({
      systemRoles: {
        admin: user.systemRoles.includes("admin"),
        donor: user.systemRoles.includes("donor"),
      },
      orgId: user.orgMembership?.organization_id || "",
      orgRole,
    });
    setEditDialogOpen(true);
  };

  const handleSaveRoles = async () => {
    if (!selectedUser) return;
    setSaving(true);

    try {
      // Update system roles
      await supabase.from("user_roles").delete().eq("user_id", selectedUser.id);

      const rolesToAdd = Object.entries(editFormData.systemRoles)
        .filter(([_, enabled]) => enabled)
        .map(([role]) => ({
          user_id: selectedUser.id,
          role: role as "admin" | "donor",
        }));

      if (rolesToAdd.length > 0) {
        const { error: rolesError } = await supabase.from("user_roles").insert(rolesToAdd);
        if (rolesError) throw rolesError;
      }

      // Update org membership
      await supabase.from("organization_members").delete().eq("user_id", selectedUser.id);

      if (editFormData.orgId && editFormData.orgRole) {
        const { error: orgError } = await supabase.from("organization_members").insert({
          user_id: selectedUser.id,
          organization_id: editFormData.orgId,
          role: editFormData.orgRole,
        });
        if (orgError) throw orgError;
      }

      toast.success("Permissões atualizadas com sucesso");
      setEditDialogOpen(false);
      fetchData();
    } catch (error: any) {
      console.error("Error saving roles:", error);
      toast.error("Erro ao guardar permissões");
    } finally {
      setSaving(false);
    }
  };

  const getSystemRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return <Badge variant="destructive">Admin</Badge>;
      case "donor":
        return <Badge variant="secondary">Doador</Badge>;
      default:
        return <Badge variant="outline">{role}</Badge>;
    }
  };

  const getOrgRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return <Badge className="bg-primary/80 hover:bg-primary/70">Admin Org</Badge>;
      case "manager":
        return <Badge className="bg-accent-foreground/80 hover:bg-accent-foreground/70 text-accent">Gestor</Badge>;
      case "technician":
      case "staff": // Legacy support
        return <Badge className="bg-muted-foreground/80 hover:bg-muted-foreground/70 text-muted">Técnico</Badge>;
      default:
        return <Badge variant="outline">{role}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Role Hierarchy Explanation */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Shield className="h-5 w-5 text-primary" />
              Roles de Sistema
            </CardTitle>
            <CardDescription>
              Permissões globais que definem o acesso geral ao sistema
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {SYSTEM_ROLES.map((role) => (
              <div key={role.value} className="flex items-center justify-between py-2 border-b last:border-0">
                <div>
                  {getSystemRoleBadge(role.value)}
                </div>
                <p className="text-sm text-muted-foreground ml-3 flex-1">{role.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Building2 className="h-5 w-5 text-primary" />
              Roles de Organização
            </CardTitle>
            <CardDescription>
              Permissões específicas dentro de uma organização (hospital/banco de sangue)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {ORG_ROLES.map((role) => (
              <div key={role.value} className="flex items-center justify-between py-2 border-b last:border-0">
                <div>
                  {getOrgRoleBadge(role.value)}
                </div>
                <p className="text-sm text-muted-foreground ml-3 flex-1">{role.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Info Card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-4">
          <div className="flex gap-3">
            <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="text-sm text-foreground">
              <p className="font-medium mb-1">Como funcionam as permissões?</p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li><strong>Admin de Sistema</strong> tem acesso global a todas as organizações</li>
                <li><strong>Roles de Organização</strong> (Admin/Gestor/Técnico) definem permissões dentro de um hospital específico</li>
                <li>Funcionários e doadores são contas separadas - cada tipo de utilizador tem sua própria interface</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Gestão de Permissões por Utilizador</CardTitle>
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar por nome ou email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filtrar por role" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="admin">Administradores (Sistema)</SelectItem>
                <SelectItem value="donor">Doadores</SelectItem>
                <SelectItem value="org_technician">Técnicos (Org)</SelectItem>
                <SelectItem value="no_role">Sem Role</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Utilizador</TableHead>
                  <TableHead>Roles de Sistema</TableHead>
                  <TableHead>Organização</TableHead>
                  <TableHead>Role na Org</TableHead>
                  <TableHead className="w-[80px]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      Nenhum utilizador encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{user.full_name}</p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 flex-wrap">
                          {user.systemRoles.length === 0 ? (
                            <span className="text-muted-foreground text-sm">Nenhum</span>
                          ) : (
                            user.systemRoles.map((role) => (
                              <span key={role}>{getSystemRoleBadge(role)}</span>
                            ))
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {user.orgMembership ? (
                          <span className="text-sm">{user.orgMembership.organization_name}</span>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {user.orgMembership ? (
                          getOrgRoleBadge(user.orgMembership.role)
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditClick(user)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Editar permissões</TooltipContent>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Editar Permissões</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-6 py-4">
              <div className="text-sm text-muted-foreground">
                A editar: <strong>{selectedUser.full_name}</strong> ({selectedUser.email})
              </div>

              {/* System Roles */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Roles de Sistema
                </Label>
                <div className="space-y-2 ml-6">
                  {SYSTEM_ROLES.map((role) => (
                    <div key={role.value} className="flex items-center space-x-2">
                      <Checkbox
                        id={`system-${role.value}`}
                        checked={editFormData.systemRoles[role.value as keyof typeof editFormData.systemRoles]}
                        onCheckedChange={(checked) =>
                          setEditFormData({
                            ...editFormData,
                            systemRoles: {
                              ...editFormData.systemRoles,
                              [role.value]: checked as boolean,
                            },
                          })
                        }
                      />
                      <label htmlFor={`system-${role.value}`} className="text-sm cursor-pointer">
                        {role.label} - <span className="text-muted-foreground">{role.description}</span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Organization Role */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2">
                  <Building2 className="h-4 w-4" />
                  Associação a Organização
                </Label>
                <div className="grid gap-3 ml-6">
                  <div className="space-y-2">
                    <Label className="text-sm">Organização</Label>
                    <Select
                      value={editFormData.orgId || "none"}
                      onValueChange={(value) =>
                        setEditFormData({ ...editFormData, orgId: value === "none" ? "" : value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecionar organização" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover">
                        <SelectItem value="none">Nenhuma</SelectItem>
                        {organizations.map((org) => (
                          <SelectItem key={org.id} value={org.id}>
                            {org.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {editFormData.orgId && (
                    <div className="space-y-2">
                      <Label className="text-sm">Role na Organização</Label>
                      <Select
                        value={editFormData.orgRole}
                        onValueChange={(value) =>
                          setEditFormData({ ...editFormData, orgRole: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecionar role" />
                        </SelectTrigger>
                        <SelectContent className="bg-popover">
                          {ORG_ROLES.map((role) => (
                            <SelectItem key={role.value} value={role.value}>
                              {role.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSaveRoles} disabled={saving}>
              {saving ? "A guardar..." : "Guardar Alterações"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
