import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarPlus, CalendarCheck, Clock, MapPin } from "lucide-react";
import { format, parseISO } from "date-fns";
import { pt } from "date-fns/locale";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function NextDonationCard() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  // Fetch next scheduled donation/appointment
  const { data: nextAppointment } = useQuery({
    queryKey: ["next-appointment", profile?.id],
    queryFn: async () => {
      if (!profile?.id) return null;

      // First get donor record
      const { data: donor } = await supabase
        .from("donors")
        .select("id")
        .eq("user_id", profile.id)
        .single();

      if (!donor) return null;

      // Check for scheduled donations
      const { data: donation } = await supabase
        .from("donations")
        .select("scheduled_date, location")
        .eq("donor_id", donor.id)
        .eq("status", "scheduled")
        .gte("scheduled_date", new Date().toISOString())
        .order("scheduled_date", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (donation) {
        return {
          type: "donation" as const,
          date: donation.scheduled_date,
          location: donation.location,
        };
      }

      // Check for appointment bookings
      const { data: booking } = await supabase
        .from("appointment_bookings")
        .select(`
          id,
          appointment_slots (
            date,
            start_time,
            location,
            organizations (name)
          )
        `)
        .eq("donor_id", donor.id)
        .eq("status", "confirmed")
        .gte("appointment_slots.date", new Date().toISOString().split("T")[0])
        .order("appointment_slots(date)", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (booking?.appointment_slots) {
        const slot = booking.appointment_slots as any;
        return {
          type: "appointment" as const,
          date: `${slot.date}T${slot.start_time}`,
          location: slot.location || slot.organizations?.name || "Local a definir",
        };
      }

      return null;
    },
    enabled: !!profile?.id,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // If there's a scheduled appointment, show it
  if (nextAppointment) {
    return (
      <Card className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-primary/20">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-primary/10 rounded-full">
                <CalendarCheck className="h-6 w-6 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-lg">Próxima Doação Agendada</h3>
                  <Badge variant="default" className="bg-primary">Confirmado</Badge>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-2 text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>
                      {format(parseISO(nextAppointment.date), "EEEE, d 'de' MMMM 'às' HH:mm", { locale: pt })}
                    </span>
                  </div>
                  <span className="hidden sm:inline">•</span>
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    <span>{nextAppointment.location}</span>
                  </div>
                </div>
              </div>
            </div>
            <Button variant="outline" onClick={() => navigate("/scheduling")}>
              Ver Detalhes
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // If no appointment, show CTA to schedule
  return (
    <Card className="bg-gradient-to-r from-green-500/10 via-green-500/5 to-transparent border-green-500/20">
      <CardContent className="pt-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-green-500/10 rounded-full">
              <CalendarPlus className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Agende sua Próxima Doação</h3>
              <p className="text-muted-foreground mt-1">
                Sua doação pode salvar até 3 vidas! Escolha a data e local mais conveniente para você.
              </p>
            </div>
          </div>
          <Button 
            onClick={() => navigate("/scheduling")} 
            className="bg-green-600 hover:bg-green-700 whitespace-nowrap"
          >
            <CalendarPlus className="h-4 w-4 mr-2" />
            Agendar Agora
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
