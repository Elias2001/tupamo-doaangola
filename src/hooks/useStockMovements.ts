import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface StockMovement {
  id: string;
  stock_id: string | null;
  blood_type: string;
  quantity_ml: number;
  movement_type: string;
  previous_status: string | null;
  new_status: string | null;
  location: string | null;
  donor_id: string | null;
  performed_by: string | null;
  organization_id: string | null;
  notes: string | null;
  created_at: string;
  performer_name?: string;
  donor_name?: string;
}

export function useStockMovements(organizationId?: string | null, limit = 50) {
  return useQuery({
    queryKey: ["stock-movements", organizationId, limit],
    queryFn: async (): Promise<StockMovement[]> => {
      let query = supabase
        .from("stock_movements")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (organizationId) {
        query = query.eq("organization_id", organizationId);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch performer and donor names
      const performerIds = [...new Set((data || []).map(m => m.performed_by).filter(Boolean))];
      const donorIds = [...new Set((data || []).map(m => m.donor_id).filter(Boolean))];

      let profilesMap: Record<string, string> = {};
      let donorNamesMap: Record<string, string> = {};

      if (performerIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", performerIds as string[]);
        profiles?.forEach(p => { profilesMap[p.id] = p.full_name; });
      }

      if (donorIds.length > 0) {
        const { data: donors } = await supabase
          .from("donors")
          .select("id, user_id")
          .in("id", donorIds as string[]);
        if (donors && donors.length > 0) {
          const userIds = donors.map(d => d.user_id).filter(Boolean);
          const { data: donorProfiles } = await supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", userIds);
          donorProfiles?.forEach(p => {
            const donor = donors.find(d => d.user_id === p.id);
            if (donor) donorNamesMap[donor.id] = p.full_name;
          });
        }
      }

      return (data || []).map(m => ({
        ...m,
        performer_name: m.performed_by ? profilesMap[m.performed_by] : undefined,
        donor_name: m.donor_id ? donorNamesMap[m.donor_id] : undefined,
      }));
    },
    staleTime: 1000 * 60 * 2,
  });
}
