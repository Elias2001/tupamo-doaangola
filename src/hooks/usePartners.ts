import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type PartnerCategory = 'pharmacy' | 'restaurant' | 'gym' | 'store' | 'entertainment' | 'health' | 'other';

export interface Partner {
  id: string;
  name: string;
  logo_url: string | null;
  category: PartnerCategory;
  description: string | null;
  address: string | null;
  city: string;
  contact_email: string | null;
  contact_phone: string | null;
  website_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PartnerFormData {
  name: string;
  category: PartnerCategory;
  city: string;
  logo_url?: string;
  description?: string;
  address?: string;
  contact_email?: string;
  contact_phone?: string;
  website_url?: string;
  is_active?: boolean;
}

export function usePartners() {
  return useQuery({
    queryKey: ["partners"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("partners")
        .select("*")
        .order("name");

      if (error) throw error;
      return data as Partner[];
    },
  });
}

export function useActivePartners() {
  return useQuery({
    queryKey: ["partners", "active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("partners")
        .select("*")
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      return data as Partner[];
    },
  });
}

export function useCreatePartner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: PartnerFormData) => {
      const { data: partner, error } = await supabase
        .from("partners")
        .insert(data)
        .select()
        .single();

      if (error) throw error;
      return partner;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partners"] });
      toast.success("Parceiro criado com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao criar parceiro: " + error.message);
    },
  });
}

export function useUpdatePartner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<PartnerFormData> }) => {
      const { data: partner, error } = await supabase
        .from("partners")
        .update(data)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return partner;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partners"] });
      toast.success("Parceiro actualizado com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao actualizar parceiro: " + error.message);
    },
  });
}

export function useDeletePartner() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("partners")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partners"] });
      toast.success("Parceiro eliminado com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao eliminar parceiro: " + error.message);
    },
  });
}

export const partnerCategoryLabels: Record<PartnerCategory, string> = {
  pharmacy: "Farmácia",
  restaurant: "Restaurante",
  gym: "Ginásio",
  store: "Loja",
  entertainment: "Entretenimento",
  health: "Saúde",
  other: "Outro",
};
