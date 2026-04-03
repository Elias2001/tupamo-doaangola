import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface BloodStockItem {
  id: string;
  blood_type: string;
  quantity_ml: number;
  expiry_date: string;
  status: string;
  location: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  organization_id: string | null;
}

export function useBloodStock(organizationId?: string | null) {
  return useQuery({
    queryKey: ["blood-stock", organizationId],
    queryFn: async (): Promise<BloodStockItem[]> => {
      let query = supabase
        .from("blood_stock")
        .select("id, blood_type, quantity_ml, expiry_date, status, location, notes, created_at, updated_at, organization_id")
        .order("created_at", { ascending: false });

      // Filter by organization if provided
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

export function useAvailableBloodStock(organizationId?: string | null) {
  return useQuery({
    queryKey: ["blood-stock", "available", organizationId],
    queryFn: async (): Promise<BloodStockItem[]> => {
      let query = supabase
        .from("blood_stock")
        .select("id, blood_type, quantity_ml, expiry_date, status, location, notes, created_at, updated_at, organization_id")
        .eq("status", "available")
        .order("expiry_date", { ascending: true });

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

// Helper function to get available stock count by blood type
export function getAvailableStockByType(
  stock: BloodStockItem[],
  bloodType: string
): number {
  return stock.filter((item) => item.blood_type === bloodType).length;
}

// Helper function to check if there's enough stock for a request
export function hasAvailableStock(
  stock: BloodStockItem[],
  bloodType: string,
  quantityNeeded: number = 1
): boolean {
  return getAvailableStockByType(stock, bloodType) >= quantityNeeded;
}
