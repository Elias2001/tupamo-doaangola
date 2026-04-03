import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface HospitalRequest {
  id: string;
  hospital_name: string;
  blood_type: string;
  quantity_needed: number;
  urgency: string;
  status: string;
  source: string;
  patient_name: string | null;
  reason: string | null;
  city: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  tracking_code: string | null;
  created_at: string;
  required_by: string | null;
  organization_id: string | null;
}

type RequestStatus = "pending" | "approved" | "completed" | "cancelled";

export function useHospitalRequests(status?: RequestStatus, organizationId?: string | null) {
  return useQuery({
    queryKey: ["hospital-requests", status, organizationId],
    queryFn: async (): Promise<HospitalRequest[]> => {
      let query = supabase
        .from("hospital_requests")
        .select(`
          id, hospital_name, blood_type, quantity_needed, urgency, status, source,
          patient_name, reason, city, contact_phone, contact_email, tracking_code,
          created_at, required_by, organization_id
        `)
        .order("created_at", { ascending: false });

      if (status) {
        query = query.eq("status", status);
      }

      if (organizationId) {
        query = query.eq("organization_id", organizationId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 2, // 2 minutes for requests
  });
}

export function useActiveRequests(organizationId?: string | null) {
  return useQuery({
    queryKey: ["hospital-requests", "active", organizationId],
    queryFn: async (): Promise<HospitalRequest[]> => {
      let query = supabase
        .from("hospital_requests")
        .select(`
          id, hospital_name, blood_type, quantity_needed, urgency, status, source,
          patient_name, reason, city, contact_phone, contact_email, tracking_code,
          created_at, required_by, organization_id
        `)
        .in("status", ["pending", "in_progress", "approved"])
        .order("created_at", { ascending: false });

      if (organizationId) {
        query = query.eq("organization_id", organizationId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}

export function usePendingFamilyRequests(organizationId?: string | null) {
  return useQuery({
    queryKey: ["hospital-requests", "family", "pending", organizationId],
    queryFn: async (): Promise<HospitalRequest[]> => {
      let query = supabase
        .from("hospital_requests")
        .select(`
          id, hospital_name, blood_type, quantity_needed, urgency, status, source,
          patient_name, reason, city, contact_phone, contact_email, tracking_code,
          created_at, required_by, organization_id
        `)
        .eq("source", "family")
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (organizationId) {
        query = query.eq("organization_id", organizationId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}
