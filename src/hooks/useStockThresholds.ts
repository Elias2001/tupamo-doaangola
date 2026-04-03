import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface StockThreshold {
  id: string;
  organization_id: string;
  blood_type: string;
  min_quantity_ml: number;
  created_at: string;
  updated_at: string;
}

const DEFAULT_MIN_ML = 2000;

export function useStockThresholds(organizationId?: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["stock-thresholds", organizationId],
    queryFn: async (): Promise<StockThreshold[]> => {
      if (!organizationId) return [];
      const { data, error } = await supabase
        .from("stock_alert_thresholds")
        .select("*")
        .eq("organization_id", organizationId);
      if (error) throw error;
      return data || [];
    },
    enabled: !!organizationId,
  });

  const upsertMutation = useMutation({
    mutationFn: async ({ bloodType, minMl }: { bloodType: string; minMl: number }) => {
      if (!organizationId) throw new Error("Organização não definida");
      const { error } = await supabase
        .from("stock_alert_thresholds")
        .upsert({
          organization_id: organizationId,
          blood_type: bloodType,
          min_quantity_ml: minMl,
          updated_at: new Date().toISOString(),
        }, { onConflict: "organization_id,blood_type" });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-thresholds"] });
      toast.success("Limiar atualizado!");
    },
    onError: (e: any) => toast.error("Erro: " + e.message),
  });

  const getThreshold = (bloodType: string): number => {
    const t = query.data?.find(t => t.blood_type === bloodType);
    return t?.min_quantity_ml ?? DEFAULT_MIN_ML;
  };

  return { ...query, upsertThreshold: upsertMutation.mutate, getThreshold };
}
