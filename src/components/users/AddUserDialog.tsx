import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PhoneInput } from "@/components/ui/phone-input";
import { useQuery } from "@tanstack/react-query";
import { useRoles } from "@/hooks/useRoles";
import { Building2, Loader2, User } from "lucide-react";

interface AddUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  defaultOrganizationId?: string;
  defaultAccountType?: "donor" | "staff";
}

type AccountType = "donor" | "staff";

export function AddUserDialog({ 
  open, 
  onOpenChange, 
  onSuccess,
  defaultOrganizationId,
  defaultAccountType,
}: AddUserDialogProps) {
  const [loading, setLoading] = useState(false);
  const { isAdmin } = useRoles();
  const [accountType, setAccountType] = useState<AccountType>(defaultAccountType || "donor");
  const [formData, setFormData] = useState({
    email: "",
    username: "",
    full_name: "",
    phone: "",
    password: "",
    organization_id: defaultOrganizationId || "",
    organization_role: "technician",
    roles: {
      admin: false,
      donor: true,
    },
  });

  // Fetch organizations
  const { data: organizations = [], isLoading: loadingOrgs } = useQuery({
    queryKey: ["organizations-for-user"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("organizations")
        .select("id, name, type, city")
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      return data || [];
    },
    enabled: open,
  });

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (!open) {
      setAccountType(defaultAccountType || "donor");
      setFormData({
        email: "",
        username: "",
        full_name: "",
        phone: "",
        password: "",
        organization_id: defaultOrganizationId || "",
        organization_role: "technician",
        roles: {
          admin: false,
          donor: true,
        },
      });
    } else {
      // When dialog opens, apply defaults
      if (defaultAccountType) {
        setAccountType(defaultAccountType);
      }
      if (defaultOrganizationId) {
        setFormData(prev => ({ ...prev, organization_id: defaultOrganizationId }));
      }
    }
  }, [open, defaultAccountType, defaultOrganizationId]);

  // Validate username format
  const isUsernameValid = (username: string) => {
    const regex = /^[a-z0-9._-]{3,30}$/;
    return regex.test(username);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate based on account type
    if (accountType === "staff") {
      if (!formData.username) {
        toast.error("Username é obrigatório para funcionários");
        return;
      }
      if (!isUsernameValid(formData.username)) {
        toast.error("Username inválido. Use apenas letras minúsculas, números, pontos, hífens e underscores (3-30 caracteres)");
        return;
      }
      if (!formData.organization_id) {
        toast.error("Funcionários devem estar associados a uma organização");
        return;
      }
    } else {
      if (!formData.email) {
        toast.error("Email é obrigatório para doadores");
        return;
      }
    }

    setLoading(true);

    try {
      // Build roles array
      const rolesToAdd: ("admin" | "donor")[] = [];
      if (formData.roles.admin) rolesToAdd.push("admin");
      if (accountType === "donor" && formData.roles.donor) rolesToAdd.push("donor");
      if (rolesToAdd.length === 0) rolesToAdd.push("donor");

      // Use edge function to create user
      const response = await supabase.functions.invoke("create-user", {
        body: {
          email: accountType === "donor" ? formData.email : undefined,
          username: accountType === "staff" ? formData.username : undefined,
          password: formData.password,
          full_name: formData.full_name,
          phone: formData.phone || undefined,
          roles: rolesToAdd,
          account_type: accountType,
          organization_id: formData.organization_id || undefined,
          organization_role: formData.organization_role,
        },
      });

      if (response.error) {
        throw new Error(response.error.message || "Erro ao criar utilizador");
      }

      if (response.data?.error) {
        throw new Error(response.data.error);
      }

      const successMessage = accountType === "staff" 
        ? `Funcionário criado! Username: ${formData.username}`
        : "Utilizador criado com sucesso!";
      
      toast.success(successMessage);
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error creating user:", error);
      toast.error("Erro ao criar utilizador: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Adicionar Novo Utilizador</DialogTitle>
        </DialogHeader>
        
        {/* Account type selector */}
        <Tabs value={accountType} onValueChange={(v) => setAccountType(v as AccountType)} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="donor" className="gap-2">
              <User className="h-4 w-4" />
              Doador
            </TabsTrigger>
            <TabsTrigger value="staff" className="gap-2">
              <Building2 className="h-4 w-4" />
              Funcionário
            </TabsTrigger>
          </TabsList>
          
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="full_name">Nome Completo *</Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                required
              />
            </div>

            {/* Email for donors, Username for staff */}
            {accountType === "donor" ? (
              <div className="space-y-2">
                <Label htmlFor="email">E-mail *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="utilizador@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="username">Nome de Utilizador *</Label>
                <Input
                  id="username"
                  type="text"
                  placeholder="nome.utilizador"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, '') })}
                  required
                  maxLength={30}
                />
                <p className="text-xs text-muted-foreground">
                  Apenas letras minúsculas, números, pontos, hífens e underscores (3-30 caracteres)
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="phone">Telefone</Label>
              <PhoneInput
                value={formData.phone}
                onChange={(value) => setFormData({ ...formData, phone: value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Senha Inicial *</Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                minLength={6}
              />
              <p className="text-xs text-muted-foreground">Mínimo 6 caracteres</p>
            </div>

            {/* System roles - only for donors */}
            {accountType === "donor" && (
              <div className="space-y-2">
                <Label>Roles de Sistema</Label>
                <div className="space-y-2">
                  {isAdmin && (
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="role-admin"
                        checked={formData.roles.admin}
                        onCheckedChange={(checked) =>
                          setFormData({
                            ...formData,
                            roles: { ...formData.roles, admin: checked as boolean },
                          })
                        }
                      />
                      <label htmlFor="role-admin" className="text-sm cursor-pointer">
                        Administrador de Sistema - Acesso global completo
                      </label>
                    </div>
                  )}
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="role-donor"
                      checked={formData.roles.donor}
                      onCheckedChange={(checked) =>
                        setFormData({
                          ...formData,
                          roles: { ...formData.roles, donor: checked as boolean },
                        })
                      }
                    />
                    <label htmlFor="role-donor" className="text-sm cursor-pointer">
                      Doador - Pode ver doações, recompensas e agendar
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Organization association */}
            <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <Label>
                  {accountType === "staff" ? "Organização *" : "Associar a Organização (opcional)"}
                </Label>
              </div>
              
              {loadingOrgs ? (
                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Carregando...
                </div>
              ) : organizations.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhuma organização cadastrada. Crie uma organização primeiro.
                </p>
              ) : (
                <>
                  <Select
                    value={formData.organization_id}
                    onValueChange={(value) =>
                      setFormData({ ...formData, organization_id: value })
                    }
                    required={accountType === "staff"}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={accountType === "staff" ? "Selecione uma organização" : "Selecione uma organização (opcional)"} />
                    </SelectTrigger>
                    <SelectContent>
                      {organizations.map((org) => (
                        <SelectItem key={org.id} value={org.id}>
                          {org.name} ({org.city})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {formData.organization_id && (
                    <div className="space-y-2">
                      <Label>Função na Organização</Label>
                      <Select
                        value={formData.organization_role}
                        onValueChange={(value) =>
                          setFormData({ ...formData, organization_role: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin - Gestor principal da organização</SelectItem>
                          <SelectItem value="manager">Gestor - Aprovar pedidos e campanhas</SelectItem>
                          <SelectItem value="technician">Técnico - Registar doações e stock</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </>
              )}
              
              <p className="text-xs text-muted-foreground">
                {accountType === "staff" 
                  ? "Funcionários devem estar associados a um hospital/banco de sangue."
                  : "Opcionalmente associe o doador a uma organização."
                }
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading} variant="destructive">
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Criando...
                  </>
                ) : (
                  accountType === "staff" ? "Criar Funcionário" : "Criar Utilizador"
                )}
              </Button>
            </div>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
