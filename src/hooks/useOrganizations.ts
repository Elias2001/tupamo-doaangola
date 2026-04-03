import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface Organization {
  id: string;
  name: string;
  type: "hospital" | "hemocenter" | "clinic" | "blood_bank";
  city: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  contact_phone: string | null;
  contact_email: string | null;
  logo_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: "admin" | "manager" | "staff";
  created_at: string;
  organization?: Organization;
}

export function useOrganizations() {
  return useQuery({
    queryKey: ["organizations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("organizations")
        .select("*")
        .order("name");

      if (error) throw error;
      return data as Organization[];
    },
  });
}

export function useUserOrganization() {
  return useQuery({
    queryKey: ["user-organization"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from("organization_members")
        .select(`
          *,
          organization:organizations(*)
        `)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data as (OrganizationMember & { organization: Organization }) | null;
    },
  });
}

export function useOrganizationMembers(organizationId: string | undefined) {
  return useQuery({
    queryKey: ["organization-members", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      // First get members
      const { data: members, error: membersError } = await supabase
        .from("organization_members")
        .select("id, organization_id, user_id, role, created_at, updated_at")
        .eq("organization_id", organizationId);

      if (membersError) {
        console.error("Error fetching organization members:", membersError);
        throw membersError;
      }

      if (!members || members.length === 0) return [];

      // Then get profiles for those members
      const userIds = members.map(m => m.user_id);
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", userIds);

      if (profilesError) {
        console.error("Error fetching profiles:", profilesError);
        throw profilesError;
      }

      // Combine the data
      return members.map(member => ({
        ...member,
        profiles: profiles?.find(p => p.id === member.user_id) || null
      }));
    },
    enabled: !!organizationId,
  });
}

export function useCreateOrganization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (org: Omit<Organization, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await supabase
        .from("organizations")
        .insert(org)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      toast.success("Organização criada com sucesso!");
    },
    onError: (error: any) => {
      toast.error("Erro ao criar organização: " + error.message);
    },
  });
}

export function useUpdateOrganization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Organization> & { id: string }) => {
      const { data, error } = await supabase
        .from("organizations")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      toast.success("Organização atualizada com sucesso!");
    },
    onError: (error: any) => {
      toast.error("Erro ao atualizar organização: " + error.message);
    },
  });
}

export function useAddOrganizationMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (member: { organization_id: string; user_id: string; role: string }) => {
      // Check if already a member first
      const { data: existing } = await supabase
        .from("organization_members")
        .select("id")
        .eq("organization_id", member.organization_id)
        .eq("user_id", member.user_id)
        .maybeSingle();

      if (existing) {
        throw new Error("Este utilizador já é membro desta organização");
      }

      const { data, error } = await supabase
        .from("organization_members")
        .insert(member)
        .select()
        .single();

      if (error) {
        // Handle duplicate key error gracefully
        if (error.code === "23505") {
          throw new Error("Este utilizador já é membro desta organização");
        }
        throw error;
      }
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["organization-members", variables.organization_id] });
      toast.success("Membro adicionado com sucesso!");
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao adicionar membro");
    },
  });
}

export function useRemoveOrganizationMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ memberId, organizationId }: { memberId: string; organizationId: string }) => {
      const { error } = await supabase
        .from("organization_members")
        .delete()
        .eq("id", memberId);

      if (error) throw error;
      return { memberId, organizationId };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["organization-members", variables.organizationId] });
      toast.success("Membro removido com sucesso!");
    },
    onError: (error: any) => {
      toast.error("Erro ao remover membro: " + error.message);
    },
  });
}
