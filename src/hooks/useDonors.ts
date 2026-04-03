import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface DonorWithProfile {
  id: string;
  user_id: string;
  blood_type: string;
  date_of_birth: string;
  gender: string;
  city: string;
  address: string | null;
  profession: string | null;
  total_donations: number;
  is_eligible: boolean;
  last_donation_date: string | null;
  points: number;
  created_at: string;
  blood_type_verified: boolean | null;
  card_issued_at: string | null;
  card_issued_location: string | null;
  profiles: {
    full_name: string;
    email: string;
    phone: string | null;
  };
}

export function useDonors() {
  return useQuery({
    queryKey: ["donors"],
    queryFn: async (): Promise<DonorWithProfile[]> => {
      const { data, error } = await supabase
        .from("donors")
        .select(`
          id, user_id, blood_type, date_of_birth, gender, city, address, profession,
          total_donations, is_eligible, last_donation_date, points, created_at,
          blood_type_verified, card_issued_at, card_issued_location,
          profiles:user_id (
            full_name,
            email,
            phone
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useDonorById(donorId: string | undefined) {
  return useQuery({
    queryKey: ["donor", donorId],
    queryFn: async (): Promise<DonorWithProfile | null> => {
      if (!donorId) return null;
      
      const { data, error } = await supabase
        .from("donors")
        .select(`
          id, user_id, blood_type, date_of_birth, gender, city, address, profession,
          total_donations, is_eligible, last_donation_date, points, created_at,
          blood_type_verified, card_issued_at, card_issued_location,
          profiles:user_id (
            full_name,
            email,
            phone
          )
        `)
        .eq("id", donorId)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!donorId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useDonorByUserId(userId: string | undefined) {
  return useQuery({
    queryKey: ["donor", "user", userId],
    queryFn: async () => {
      if (!userId) return null;
      
      const { data, error } = await supabase
        .from("donors")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!userId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}
