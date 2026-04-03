import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Droplet, MapPin, Calendar, Clock } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { Skeleton } from "@/components/ui/skeleton";

interface DonorDonationHistoryProps {
  donorId: string;
}

export function DonorDonationHistory({ donorId }: DonorDonationHistoryProps) {
  const [donations, setDonations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("donations")
        .select("id, scheduled_date, location, status, quantity_ml, notes, organization_id")
        .eq("donor_id", donorId)
        .order("scheduled_date", { ascending: false });

      if (error) {
        console.error("Error fetching donation history:", error);
      } else {
        setDonations(data || []);
      }
      setLoading(false);
    };

    if (donorId) fetchHistory();
  }, [donorId]);

  const statusLabel: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    completed: { label: "Concluída", variant: "default" },
    scheduled: { label: "Agendada", variant: "secondary" },
    cancelled: { label: "Cancelada", variant: "destructive" },
    no_show: { label: "Não compareceu", variant: "outline" },
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (donations.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground text-sm">
        <Droplet className="h-8 w-8 mx-auto mb-2 opacity-40" />
        <p>Nenhuma doação registada para este doador.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
      {donations.map((donation) => {
        const status = statusLabel[donation.status] || { label: donation.status, variant: "outline" as const };
        return (
          <div
            key={donation.id}
            className="flex items-center justify-between p-3 rounded-lg border bg-muted/30"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                {format(new Date(donation.scheduled_date), "dd/MM/yyyy", { locale: pt })}
                <Clock className="h-3.5 w-3.5 text-muted-foreground ml-1" />
                {format(new Date(donation.scheduled_date), "HH:mm")}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" />
                {donation.location}
                {donation.quantity_ml && (
                  <span className="ml-2">• {donation.quantity_ml}ml</span>
                )}
              </div>
            </div>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
        );
      })}
    </div>
  );
}
