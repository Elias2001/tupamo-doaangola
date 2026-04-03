import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface TodayBooking {
  id: string;
  status: string;
  notes: string | null;
  donor_id: string;
  slot_id: string;
  created_at: string;
  donor: {
    id: string;
    blood_type: string;
    is_eligible: boolean;
    user_id: string;
    profile: {
      full_name: string;
      phone: string | null;
    } | null;
  } | null;
  slot: {
    id: string;
    date: string;
    start_time: string;
    end_time: string;
    location: string | null;
  } | null;
}

export function useTodayBookings(organizationId: string | undefined) {
  return useQuery({
    queryKey: ["today-bookings", organizationId],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      
      // Get slots for today from the organization
      const { data: slots, error: slotsError } = await supabase
        .from("appointment_slots")
        .select("id")
        .eq("organization_id", organizationId!)
        .eq("date", today)
        .eq("is_active", true);

      if (slotsError) throw slotsError;
      if (!slots || slots.length === 0) return [];

      const slotIds = slots.map(s => s.id);

      // Get bookings for today's slots with donor info
      const { data: bookings, error: bookingsError } = await supabase
        .from("appointment_bookings")
        .select(`
          id,
          status,
          notes,
          donor_id,
          slot_id,
          created_at,
          donor:donors!appointment_bookings_donor_id_fkey(
            id,
            blood_type,
            is_eligible,
            user_id,
            profile:profiles!donors_user_id_fkey(
              full_name,
              phone
            )
          ),
          slot:appointment_slots!appointment_bookings_slot_id_fkey(
            id,
            date,
            start_time,
            end_time,
            location
          )
        `)
        .in("slot_id", slotIds)
        .order("created_at", { ascending: true });

      if (bookingsError) throw bookingsError;

      // Sort by slot start time
      const sortedBookings = (bookings || []).sort((a, b) => {
        const timeA = a.slot?.start_time || "";
        const timeB = b.slot?.start_time || "";
        return timeA.localeCompare(timeB);
      });

      return sortedBookings as TodayBooking[];
    },
    enabled: !!organizationId,
  });
}

export function useTodayBookingsStats(organizationId: string | undefined) {
  const { data: bookings = [], isLoading } = useTodayBookings(organizationId);
  
  const stats = {
    total: bookings.length,
    confirmed: bookings.filter(b => b.status === "confirmed").length,
    checkedIn: bookings.filter(b => b.status === "checked_in").length,
    completed: bookings.filter(b => b.status === "completed").length,
    noShow: bookings.filter(b => b.status === "no_show").length,
  };

  return { stats, isLoading };
}
