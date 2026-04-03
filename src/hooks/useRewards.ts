import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Partner } from "./usePartners";

export type RewardType = 'discount' | 'free_item' | 'voucher' | 'experience';

export interface Reward {
  id: string;
  partner_id: string;
  title: string;
  description: string;
  image_url: string | null;
  points_cost: number;
  reward_type: RewardType;
  discount_percentage: number | null;
  quantity_available: number | null;
  quantity_redeemed: number;
  max_per_donor: number;
  min_donor_level: string;
  valid_from: string;
  valid_until: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  partner?: Partner;
}

export interface RewardFormData {
  partner_id: string;
  title: string;
  description: string;
  points_cost: number;
  reward_type: RewardType;
  image_url?: string;
  discount_percentage?: number;
  quantity_available?: number;
  max_per_donor?: number;
  min_donor_level?: string;
  valid_from?: string;
  valid_until?: string;
  is_active?: boolean;
}

export function useRewards() {
  return useQuery({
    queryKey: ["rewards"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rewards")
        .select("*, partner:partners(*)")
        .order("points_cost");

      if (error) throw error;
      return data as (Reward & { partner: Partner })[];
    },
  });
}

export function useAvailableRewards() {
  return useQuery({
    queryKey: ["rewards", "available"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rewards")
        .select("*, partner:partners(*)")
        .eq("is_active", true)
        .order("points_cost");

      if (error) throw error;
      return data as (Reward & { partner: Partner })[];
    },
  });
}

export function useCreateReward() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: RewardFormData) => {
      const { data: reward, error } = await supabase
        .from("rewards")
        .insert(data)
        .select()
        .single();

      if (error) throw error;
      return reward;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rewards"] });
      toast.success("Recompensa criada com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao criar recompensa: " + error.message);
    },
  });
}

export function useUpdateReward() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<RewardFormData> }) => {
      const { data: reward, error } = await supabase
        .from("rewards")
        .update(data)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return reward;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rewards"] });
      toast.success("Recompensa actualizada com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao actualizar recompensa: " + error.message);
    },
  });
}

export function useDeleteReward() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("rewards")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rewards"] });
      toast.success("Recompensa eliminada com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao eliminar recompensa: " + error.message);
    },
  });
}

export const rewardTypeLabels: Record<RewardType, string> = {
  discount: "Desconto",
  free_item: "Item Grátis",
  voucher: "Voucher",
  experience: "Experiência",
};
