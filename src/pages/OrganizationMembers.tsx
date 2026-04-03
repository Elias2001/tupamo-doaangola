import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, UserPlus, Building2 } from "lucide-react";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useOrganizationMembers, useAddOrganizationMember, useRemoveOrganizationMember, useOrganizations } from "@/hooks/useOrganizations";
import { useRoles } from "@/hooks/useRoles";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { MemberToDonorDialog } from "@/components/members/MemberToDonorDialog";
import { AddUserDialog } from "@/components/users/AddUserDialog";
import {
  MemberStatsCards,
  MembersTable,
  AddMemberDialog,
  EditRoleDialog,
  RemoveMemberDialog,
} from "@/components/organization-members";

export default function OrganizationMembers() {
  const { userOrganization, hasOrganization, isLoading: orgLoading } = useUserOrganization();
  const { isAdmin } = useRoles();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Admin organization selector state
  const [selectedOrganizationId, setSelectedOrganizationId] = useState<string | null>(null);
  const [showAddStaffDialog, setShowAddStaffDialog] = useState(false);
  
  // Fetch all organizations for admin
  const { data: allOrganizations = [], isLoading: orgsLoading } = useOrganizations();

  // State for dialogs
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const [showDonorDialog, setShowDonorDialog] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any>(null);

  // Edit role state
  const [editingRole, setEditingRole] = useState<"admin" | "manager" | "technician">("technician");

  // For admins without org, use selected org; for others, use their org
  const effectiveOrgId = isAdmin && !hasOrganization 
    ? selectedOrganizationId 
    : userOrganization?.organization_id;

  // Get selected organization details for display
  const selectedOrganization = allOrganizations.find(org => org.id === selectedOrganizationId);

  const { data: members = [], isLoading: membersLoading } = useOrganizationMembers(effectiveOrgId || undefined);
  const addMember = useAddOrganizationMember();
  const removeMember = useRemoveOrganizationMember();

  // Check if current user can manage members (org admin, org manager, or system admin/manager)
  const canManageMembers = isAdmin || userOrganization?.role === "admin" || userOrganization?.role === "manager";

  // Auto-select first organization for admin without org
  useEffect(() => {
    if (isAdmin && !hasOrganization && !selectedOrganizationId && allOrganizations.length > 0) {
      setSelectedOrganizationId(allOrganizations[0].id);
    }
  }, [isAdmin, hasOrganization, selectedOrganizationId, allOrganizations]);

  // Fetch which members are already donors
  const { data: donorUserIds = new Set<string>(), refetch: refetchDonors } = useQuery({
    queryKey: ["member-donor-status", effectiveOrgId],
    queryFn: async () => {
      if (!members || members.length === 0) return new Set<string>();
      
      const userIds = members.map((m: any) => m.user_id);
      const { data: donors } = await supabase
        .from("donors")
        .select("user_id")
        .in("user_id", userIds);

      return new Set(donors?.map(d => d.user_id) || []);
    },
    enabled: !!effectiveOrgId && members.length > 0,
  });

  // Update member role mutation
  const updateMemberRole = useMutation({
    mutationFn: async ({ memberId, newRole }: { memberId: string; newRole: string }) => {
      const { error } = await supabase
        .from("organization_members")
        .update({ role: newRole })
        .eq("id", memberId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization-members", effectiveOrgId] });
      toast.success("Papel do membro atualizado com sucesso!");
      setShowEditDialog(false);
      setSelectedMember(null);
    },
    onError: (error: any) => {
      toast.error("Erro ao atualizar papel: " + error.message);
    },
  });

  const handleAddMember = async (userId: string, role: "admin" | "manager" | "technician") => {
    if (!effectiveOrgId) {
      toast.error("Erro: Organização não encontrada. Por favor, atualize a página.");
      return;
    }

    try {
      await addMember.mutateAsync({
        organization_id: effectiveOrgId,
        user_id: userId,
        role,
      });
      setShowAddDialog(false);
    } catch (error: any) {
      console.error("Error adding member:", error);
      toast.error("Erro ao adicionar membro: " + (error?.message || "Tente novamente"));
    }
  };

  const handleRemoveMember = async () => {
    if (!selectedMember || !effectiveOrgId) return;

    await removeMember.mutateAsync({
      memberId: selectedMember.id,
      organizationId: effectiveOrgId,
    });

    setShowRemoveDialog(false);
    setSelectedMember(null);
  };

  const handleUpdateRole = async () => {
    if (!selectedMember) return;

    await updateMemberRole.mutateAsync({
      memberId: selectedMember.id,
      newRole: editingRole,
    });
  };

  const openEditDialog = (member: any) => {
    setSelectedMember(member);
    setEditingRole(member.role);
    setShowEditDialog(true);
  };

  const openRemoveDialog = (member: any) => {
    if (member.user_id === user?.id) {
      toast.error("Não pode remover-se a si mesmo da organização");
      return;
    }
    setSelectedMember(member);
    setShowRemoveDialog(true);
  };

  const openDonorDialog = (member: any) => {
    setSelectedMember(member);
    setShowDonorDialog(true);
  };

  if (orgLoading || (isAdmin && !hasOrganization && orgsLoading)) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
            <p className="text-muted-foreground">Carregando...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!hasOrganization && !isAdmin) {
    return (
      <DashboardLayout>
        <Card className="max-w-md mx-auto mt-8">
          <CardContent className="pt-6 text-center">
            <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-lg font-semibold mb-2">Sem Organização</h2>
            <p className="text-muted-foreground">
              Você não está associado a nenhuma organização.
              Contacte um administrador para ser adicionado.
            </p>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  if (isAdmin && !hasOrganization && allOrganizations.length === 0) {
    return (
      <DashboardLayout>
        <Card className="max-w-md mx-auto mt-8">
          <CardContent className="pt-6 text-center">
            <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-lg font-semibold mb-2">Sem Organizações</h2>
            <p className="text-muted-foreground">
              Não existem organizações no sistema. Crie uma organização primeiro na página de Organizações.
            </p>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Users className="h-8 w-8" />
              Gestão de Membros
            </h1>
            <p className="text-muted-foreground">
              {hasOrganization 
                ? userOrganization?.organization_name 
                : selectedOrganization?.name || "Selecione uma organização"}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Organization selector for admins without org */}
            {isAdmin && !hasOrganization && (
              <Select 
                value={selectedOrganizationId ?? undefined} 
                onValueChange={(value) => setSelectedOrganizationId(value)}
              >
                <SelectTrigger className="w-[280px]">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <SelectValue placeholder="Selecione uma organização" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {allOrganizations.map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      <div className="flex flex-col">
                        <span>{org.name}</span>
                        <span className="text-xs text-muted-foreground">{org.city}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {canManageMembers && effectiveOrgId && (
              <Button onClick={() => setShowAddDialog(true)}>
                <UserPlus className="mr-2 h-4 w-4" />
                Adicionar Membro
              </Button>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <MemberStatsCards members={members} />

        {/* Members Table */}
        <MembersTable
          members={members}
          membersLoading={membersLoading}
          canManageMembers={canManageMembers}
          currentUserId={user?.id}
          donorUserIds={donorUserIds}
          onAddMember={() => setShowAddDialog(true)}
          onEditMember={openEditDialog}
          onRemoveMember={openRemoveDialog}
          onMakeDonor={openDonorDialog}
        />
      </div>

      {/* Add Member Dialog */}
      <AddMemberDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        members={members}
        onAddMember={handleAddMember}
        isLoading={addMember.isPending}
        showCreateStaffOption={isAdmin}
        onCreateStaff={() => setShowAddStaffDialog(true)}
      />

      {/* Edit Role Dialog */}
      <EditRoleDialog
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        member={selectedMember}
        currentRole={editingRole}
        onRoleChange={setEditingRole}
        onSubmit={handleUpdateRole}
        isLoading={updateMemberRole.isPending}
      />

      {/* Remove Member Dialog */}
      <RemoveMemberDialog
        open={showRemoveDialog}
        onOpenChange={setShowRemoveDialog}
        member={selectedMember}
        onConfirm={handleRemoveMember}
        isLoading={removeMember.isPending}
      />

      {/* Member to Donor Dialog */}
      <MemberToDonorDialog
        open={showDonorDialog}
        onOpenChange={setShowDonorDialog}
        member={selectedMember}
        organizationId={effectiveOrgId || ""}
        onSuccess={() => {
          refetchDonors();
          queryClient.invalidateQueries({ queryKey: ["organization-members", effectiveOrgId] });
        }}
      />

      {/* Add Staff Dialog for Admins */}
      <AddUserDialog
        open={showAddStaffDialog}
        onOpenChange={setShowAddStaffDialog}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["organization-members", effectiveOrgId] });
        }}
        defaultOrganizationId={effectiveOrgId || undefined}
        defaultAccountType="staff"
      />
    </DashboardLayout>
  );
}
