import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface AppointmentSlot {
  id: string;
  organization_id: string;
  date: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  current_bookings: number;
  location: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  organization?: {
    name: string;
    city: string;
  };
}

export interface AppointmentBooking {
  id: string;
  slot_id: string;
  donor_id: string;
  status: string;
  notes: string | null;
  created_at: string;
  slot?: AppointmentSlot;
  donor?: {
    blood_type: string;
    profiles?: {
      full_name: string;
      email: string;
      phone: string;
    };
  };
}

export function useAppointmentSlots(organizationId?: string | null) {
  return useQuery({
    queryKey: ["appointment-slots", organizationId],
    queryFn: async (): Promise<AppointmentSlot[]> => {
      let query = supabase
        .from("appointment_slots")
        .select(`
          *,
          organization:organizations(name, city)
        `)
        .eq("is_active", true)
        .gte("date", new Date().toISOString().split("T")[0])
        .order("date", { ascending: true })
        .order("start_time", { ascending: true });

      if (organizationId) {
        query = query.eq("organization_id", organizationId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 2,
  });
}

export function useAvailableSlots(organizationId?: string | null) {
  return useQuery({
    queryKey: ["available-slots", organizationId],
    queryFn: async (): Promise<AppointmentSlot[]> => {
      let query = supabase
        .from("appointment_slots")
        .select(`
          *,
          organization:organizations(name, city)
        `)
        .eq("is_active", true)
        .gte("date", new Date().toISOString().split("T")[0])
        .order("date", { ascending: true })
        .order("start_time", { ascending: true });

      if (organizationId) {
        query = query.eq("organization_id", organizationId);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      // Filter slots with available capacity
      return (data || []).filter(slot => slot.current_bookings < slot.max_capacity);
    },
    staleTime: 1000 * 60 * 2,
  });
}

export function useMyBookings() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["my-bookings", user?.id],
    queryFn: async (): Promise<AppointmentBooking[]> => {
      // First get donor id
      const { data: donor } = await supabase
        .from("donors")
        .select("id")
        .eq("user_id", user?.id)
        .maybeSingle();

      if (!donor) return [];

      const { data, error } = await supabase
        .from("appointment_bookings")
        .select(`
          *,
          slot:appointment_slots(
            *,
            organization:organizations(name, city)
          )
        `)
        .eq("donor_id", donor.id)
        .neq("status", "cancelled")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
    staleTime: 1000 * 60 * 2,
  });
}

export function useSlotBookings(slotId: string) {
  return useQuery({
    queryKey: ["slot-bookings", slotId],
    queryFn: async (): Promise<AppointmentBooking[]> => {
      const { data, error } = await supabase
        .from("appointment_bookings")
        .select(`
          *,
          donor:donors(
            blood_type,
            profiles:user_id(full_name, email, phone)
          )
        `)
        .eq("slot_id", slotId)
        .neq("status", "cancelled")
        .order("created_at", { ascending: true });

      if (error) throw error;
      return data || [];
    },
    enabled: !!slotId,
  });
}

export function useCreateSlot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (slot: {
      organization_id: string;
      date: string;
      start_time: string;
      end_time: string;
      max_capacity: number;
      location?: string;
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from("appointment_slots")
        .insert(slot)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
      queryClient.invalidateQueries({ queryKey: ["available-slots"] });
      toast.success("Horário criado com sucesso!");
    },
    onError: (error: any) => {
      console.error("Error creating slot:", error);
      toast.error("Erro ao criar horário");
    },
  });
}

export function useDeleteSlot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (slotId: string) => {
      const { error } = await supabase
        .from("appointment_slots")
        .update({ is_active: false })
        .eq("id", slotId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
      queryClient.invalidateQueries({ queryKey: ["available-slots"] });
      toast.success("Horário removido!");
    },
    onError: (error: any) => {
      console.error("Error deleting slot:", error);
      toast.error("Erro ao remover horário");
    },
  });
}

export function useBookSlot() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ slotId, notes }: { slotId: string; notes?: string }) => {
      // Get donor id
      const { data: donor, error: donorError } = await supabase
        .from("donors")
        .select("id")
        .eq("user_id", user?.id)
        .single();

      if (donorError || !donor) {
        throw new Error("Você precisa estar cadastrado como doador para agendar");
      }

      const { data, error } = await supabase
        .from("appointment_bookings")
        .insert({
          slot_id: slotId,
          donor_id: donor.id,
          notes,
        })
        .select()
        .single();

      if (error) {
        if (error.code === "23505") {
          throw new Error("Você já tem um agendamento para este horário");
        }
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["available-slots"] });
      queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
      toast.success("Agendamento confirmado!");
    },
    onError: (error: any) => {
      console.error("Error booking slot:", error);
      toast.error(error.message || "Erro ao agendar");
    },
  });
}

export function useCancelBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ bookingId, reason }: { bookingId: string; reason?: string }) => {
      const { error } = await supabase
        .from("appointment_bookings")
        .update({
          status: "cancelled",
          cancelled_at: new Date().toISOString(),
          cancelled_reason: reason,
        })
        .eq("id", bookingId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["available-slots"] });
      queryClient.invalidateQueries({ queryKey: ["appointment-slots"] });
      queryClient.invalidateQueries({ queryKey: ["slot-bookings"] });
      toast.success("Agendamento cancelado");
    },
    onError: (error: any) => {
      console.error("Error cancelling booking:", error);
      toast.error("Erro ao cancelar agendamento");
    },
  });
}

export function useUpdateBookingStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ bookingId, status }: { bookingId: string; status: string }) => {
      const { error } = await supabase
        .from("appointment_bookings")
        .update({ status })
        .eq("id", bookingId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["slot-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      toast.success("Status atualizado!");
    },
    onError: (error: any) => {
      console.error("Error updating booking status:", error);
      toast.error("Erro ao atualizar status");
    },
  });
}
