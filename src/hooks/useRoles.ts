import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Sistema: apenas admin e donor
export type AppRole = "admin" | "donor";

// Organização: admin, manager, technician
export type OrgRole = "admin" | "manager" | "technician";

interface OrgMembership {
  organization_id: string;
  role: OrgRole;
}

export function useRoles() {
  const { user } = useAuth();
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [orgMembership, setOrgMembership] = useState<OrgMembership | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setRoles([]);
      setOrgMembership(null);
      setLoading(false);
      return;
    }

    const fetchRolesAndMembership = async () => {
      try {
        // Fetch app roles
        const { data: rolesData, error: rolesError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id);

        if (rolesError) throw rolesError;
        
        // Filter to only include valid AppRoles (admin, donor)
        const validRoles = (rolesData?.map((r) => r.role) || []).filter(
          (role): role is AppRole => role === "admin" || role === "donor"
        );
        setRoles(validRoles);

        // Fetch organization membership
        const { data: memberData, error: memberError } = await supabase
          .from("organization_members")
          .select("organization_id, role")
          .eq("user_id", user.id)
          .maybeSingle();

        if (memberError && memberError.code !== "PGRST116") {
          console.error("Error fetching org membership:", memberError);
        }
        
        if (memberData) {
          // Map 'staff' to 'technician' for backwards compatibility
          const orgRole = memberData.role === "staff" ? "technician" : memberData.role;
          setOrgMembership({
            organization_id: memberData.organization_id,
            role: orgRole as OrgRole,
          });
        } else {
          setOrgMembership(null);
        }
      } catch (error) {
        console.error("Error fetching roles:", error);
        setRoles([]);
        setOrgMembership(null);
      } finally {
        setLoading(false);
      }
    };

    fetchRolesAndMembership();
  }, [user]);

  const hasRole = (role: AppRole) => roles.includes(role);
  const isAdmin = hasRole("admin");
  const isDonor = hasRole("donor");

  // Organization-level roles
  const orgRole = orgMembership?.role || null;
  const isOrgAdmin = orgRole === "admin";
  const isOrgManager = orgRole === "manager";
  const isOrgTechnician = orgRole === "technician";
  
  // Derived permissions
  // canManage: system admin OR org admin/manager
  const canManage = isAdmin || isOrgAdmin || isOrgManager;
  
  // canOperate: can do operational tasks (register donations, manage stock)
  const canOperate = isAdmin || isOrgAdmin || isOrgManager || isOrgTechnician;

  // Legacy alias for backwards compatibility
  const isOrgStaff = isOrgTechnician;
  const isTechnician = isOrgTechnician;

  return {
    roles,
    loading,
    hasRole,
    isAdmin,
    isDonor,
    canManage,
    // Organization roles
    orgRole,
    orgMembership,
    isOrgAdmin,
    isOrgManager,
    isOrgTechnician,
    isOrgStaff, // Legacy alias
    isTechnician,
    canOperate,
  };
}
