import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface UserOrganization {
  organization_id: string;
  organization_name: string;
  organization_type: string;
  role: string;
}

export function useUserOrganization() {
  const { user } = useAuth();

  const { data: userOrganization, isLoading, refetch } = useQuery({
    queryKey: ["user-organization", user?.id],
    queryFn: async (): Promise<UserOrganization | null> => {
      if (!user?.id) return null;

      const { data, error } = await supabase
        .from("organization_members")
        .select(`
          organization_id,
          role,
          organizations (
            name,
            type
          )
        `)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Error fetching user organization:", error);
        return null;
      }

      if (!data) return null;

      const org = data.organizations as unknown as { name: string; type: string } | null;

      return {
        organization_id: data.organization_id,
        organization_name: org?.name || "Organização",
        organization_type: org?.type || "hospital",
        role: data.role,
      };
    },
    enabled: !!user?.id,
  });

  return {
    userOrganization,
    isLoading,
    hasOrganization: !!userOrganization,
    refetch,
  };
}
