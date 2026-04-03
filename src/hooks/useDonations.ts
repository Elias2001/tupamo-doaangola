import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Donation {
  id: string;
  donor_id: string;
  scheduled_date: string;
  status: string;
  location: string;
  notes: string | null;
  request_id: string | null;
  campaign_id: string | null;
  created_at: string;
  organization_id: string | null;
}

export interface DonationWithDonor extends Donation {
  donors: {
    blood_type: string;
    profiles: {
      full_name: string;
    };
  };
}

export function useDonations(organizationId?: string | null) {
  return useQuery({
    queryKey: ["donations", organizationId],
    queryFn: async (): Promise<DonationWithDonor[]> => {
      let query = supabase
        .from("donations")
        .select(`
          id, donor_id, scheduled_date, status, location, notes, request_id, campaign_id, created_at, organization_id,
          donors!inner (
            blood_type,
            profiles:user_id (
              full_name
            )
          )
        `)
        .order("scheduled_date", { ascending: false })
        .limit(100);

      if (organizationId) {
        query = query.eq("organization_id", organizationId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 3, // 3 minutes
  });
}

export function useMyDonations(donorId: string | undefined) {
  return useQuery({
    queryKey: ["my-donations", donorId],
    queryFn: async (): Promise<Donation[]> => {
      if (!donorId) return [];
      
      const { data, error } = await supabase
        .from("donations")
        .select("id, donor_id, scheduled_date, status, location, notes, request_id, campaign_id, created_at, organization_id")
        .eq("donor_id", donorId)
        .order("scheduled_date", { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!donorId,
    staleTime: 1000 * 60 * 3, // 3 minutes
  });
}

export function useRecentDonations(limit: number = 10, organizationId?: string | null) {
  return useQuery({
    queryKey: ["donations", "recent", limit, organizationId],
    queryFn: async (): Promise<DonationWithDonor[]> => {
      let query = supabase
        .from("donations")
        .select(`
          id, donor_id, scheduled_date, status, location, notes, request_id, campaign_id, created_at, organization_id,
          donors!inner (
            blood_type,
            profiles:user_id (
              full_name
            )
          )
        `)
        .order("scheduled_date", { ascending: false })
        .limit(limit);

      if (organizationId) {
        query = query.eq("organization_id", organizationId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 3, // 3 minutes
  });
}
