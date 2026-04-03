import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Campaign {
  id: string;
  title: string;
  description: string;
  blood_type: string | null;
  goal_quantity: number;
  current_quantity: number;
  start_date: string;
  end_date: string;
  status: string;
  location: string | null;
  image_url: string | null;
  created_at: string;
  created_by: string;
  organization_id: string | null;
}

export function useCampaigns(organizationId?: string | null) {
  return useQuery({
    queryKey: ["campaigns", organizationId],
    queryFn: async (): Promise<Campaign[]> => {
      let query = supabase
        .from("campaigns")
        .select(`
          id, title, description, blood_type, goal_quantity, current_quantity,
          start_date, end_date, status, location, image_url, created_at, created_by, organization_id
        `)
        .order("created_at", { ascending: false });

      if (organizationId) {
        query = query.eq("organization_id", organizationId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useActiveCampaigns() {
  return useQuery({
    queryKey: ["campaigns", "active"],
    queryFn: async (): Promise<Campaign[]> => {
      const { data, error } = await supabase
        .from("campaigns")
        .select(`
          id, title, description, blood_type, goal_quantity, current_quantity,
          start_date, end_date, status, location, image_url, created_at, created_by, organization_id
        `)
        .eq("status", "active")
        .order("start_date", { ascending: true });

      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useCampaignById(campaignId: string | undefined) {
  return useQuery({
    queryKey: ["campaign", campaignId],
    queryFn: async (): Promise<Campaign | null> => {
      if (!campaignId) return null;
      
      const { data, error } = await supabase
        .from("campaigns")
        .select(`
          id, title, description, blood_type, goal_quantity, current_quantity,
          start_date, end_date, status, location, image_url, created_at, created_by, organization_id
        `)
        .eq("id", campaignId)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!campaignId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}
