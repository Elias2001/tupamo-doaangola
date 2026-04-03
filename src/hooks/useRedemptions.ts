import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Reward } from "./useRewards";
import type { Partner } from "./usePartners";

export type RedemptionStatus = 'pending' | 'used' | 'expired' | 'cancelled';

export interface Redemption {
  id: string;
  donor_id: string;
  reward_id: string;
  redemption_code: string;
  status: RedemptionStatus;
  points_spent: number;
  redeemed_at: string;
  expires_at: string;
  used_at: string | null;
  used_by_partner: string | null;
  notes: string | null;
  reward?: Reward & { partner: Partner };
}

export interface RedeemResult {
  success: boolean;
  error?: string;
  code?: string;
  redemption_id?: string;
  points_spent?: number;
  new_balance?: number;
}

export interface UseRedemptionResult {
  success: boolean;
  error?: string;
  redemption_id?: string;
  reward_title?: string;
  partner_name?: string;
  donor_name?: string;
  points_spent?: number;
}

export function useMyRedemptions() {
  return useQuery({
    queryKey: ["redemptions", "my"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Não autenticado");

      const { data: donor } = await supabase
        .from("donors")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!donor) return [];

      const { data, error } = await supabase
        .from("reward_redemptions")
        .select("*, reward:rewards(*, partner:partners(*))")
        .eq("donor_id", donor.id)
        .order("redeemed_at", { ascending: false });

      if (error) throw error;
      return data as Redemption[];
    },
  });
}

export function usePendingRedemptionsCount() {
  return useQuery({
    queryKey: ["redemptions", "pending-count"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return 0;

      const { data: donor } = await supabase
        .from("donors")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!donor) return 0;

      const { count, error } = await supabase
        .from("reward_redemptions")
        .select("*", { count: "exact", head: true })
        .eq("donor_id", donor.id)
        .eq("status", "pending");

      if (error) throw error;
      return count || 0;
    },
  });
}

export function useRedeemReward() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ donorId, rewardId }: { donorId: string; rewardId: string }) => {
      const { data, error } = await supabase.rpc("redeem_reward", {
        p_donor_id: donorId,
        p_reward_id: rewardId,
      });

      if (error) throw error;
      return data as unknown as RedeemResult;
    },
    onSuccess: (result) => {
      if (result.success) {
        queryClient.invalidateQueries({ queryKey: ["redemptions"] });
        queryClient.invalidateQueries({ queryKey: ["rewards"] });
        queryClient.invalidateQueries({ queryKey: ["donor"] });
        toast.success("Recompensa resgatada com sucesso!", {
          description: `Código: ${result.code}`,
        });
      } else {
        toast.error(result.error || "Erro ao resgatar recompensa");
      }
    },
    onError: (error) => {
      toast.error("Erro ao resgatar recompensa: " + error.message);
    },
  });
}

export function useValidateRedemption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ code, partnerId }: { code: string; partnerId?: string }) => {
      const { data, error } = await supabase.rpc("use_redemption_code", {
        p_code: code,
        p_partner_id: partnerId || null,
      });

      if (error) throw error;
      return data as unknown as UseRedemptionResult;
    },
    onSuccess: (result) => {
      if (result.success) {
        queryClient.invalidateQueries({ queryKey: ["redemptions"] });
        toast.success("Código validado com sucesso!", {
          description: `Recompensa: ${result.reward_title}`,
        });
      } else {
        toast.error(result.error || "Erro ao validar código");
      }
    },
    onError: (error) => {
      toast.error("Erro ao validar código: " + error.message);
    },
  });
}

export const redemptionStatusLabels: Record<RedemptionStatus, string> = {
  pending: "Pendente",
  used: "Utilizado",
  expired: "Expirado",
  cancelled: "Cancelado",
};

export const redemptionStatusColors: Record<RedemptionStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  used: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  expired: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};
