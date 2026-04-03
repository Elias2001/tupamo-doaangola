import { useState } from "react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { Clock, Phone, UserCheck, CheckCircle, XCircle, Droplet, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useTodayBookings, TodayBooking } from "@/hooks/useTodayBookings";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { ListSkeleton } from "@/components/ui/skeletons";

interface TodayAppointmentsListProps {
  organizationId: string | undefined;
}

type BookingStatus = "confirmed" | "checked_in" | "completed" | "no_show" | "cancelled";

const statusConfig: Record<BookingStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  confirmed: { label: "Confirmado", variant: "outline" },
  checked_in: { label: "Check-in", variant: "secondary" },
  completed: { label: "Concluído", variant: "default" },
  no_show: { label: "Não Compareceu", variant: "destructive" },
  cancelled: { label: "Cancelado", variant: "destructive" },
};

export function TodayAppointmentsList({ organizationId }: TodayAppointmentsListProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: bookings = [], isLoading } = useTodayBookings(organizationId);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const updateBookingStatus = async (bookingId: string, newStatus: BookingStatus) => {
    setUpdatingId(bookingId);
    try {
      const { error } = await supabase
        .from("appointment_bookings")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", bookingId);

      if (error) throw error;

      toast.success(
        newStatus === "checked_in" 
          ? "Check-in realizado!" 
          : newStatus === "completed"
            ? "Doação registrada!"
            : "Status atualizado!"
      );
      
      queryClient.invalidateQueries({ queryKey: ["today-bookings"] });
    } catch (error) {
      console.error("Error updating booking:", error);
      toast.error("Erro ao atualizar status");
    } finally {
      setUpdatingId(null);
    }
  };

  const goToRegisterDonation = (booking: TodayBooking) => {
    // Navigate to donors page with the donor info pre-filled
    const donorEmail = booking.donor?.profile?.full_name;
    navigate(`/donors?tab=register&donorId=${booking.donor_id}`);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Agendamentos de Hoje</CardTitle>
        </CardHeader>
        <CardContent>
          <ListSkeleton items={5} />
        </CardContent>
      </Card>
    );
  }

  const today = new Date();
  const formattedDate = format(today, "EEEE, d 'de' MMMM", { locale: pt });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Agendamentos de Hoje
          </CardTitle>
          <CardDescription className="capitalize">{formattedDate}</CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate("/scheduling")}>
          Ver Calendário
          <ArrowRight className="h-4 w-4 ml-1" />
        </Button>
      </CardHeader>
      <CardContent>
        {bookings.length === 0 ? (
          <div className="text-center py-8">
            <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nenhum agendamento para hoje</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Horário</TableHead>
                  <TableHead>Doador</TableHead>
                  <TableHead>Tipo Sanguíneo</TableHead>
                  <TableHead>Contato</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings.map((booking) => {
                  const status = booking.status as BookingStatus;
                  const config = statusConfig[status] || statusConfig.confirmed;
                  const isUpdating = updatingId === booking.id;

                  return (
                    <TableRow key={booking.id}>
                      <TableCell className="font-medium">
                        {booking.slot?.start_time?.slice(0, 5)} - {booking.slot?.end_time?.slice(0, 5)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {booking.donor?.profile?.full_name || "Doador"}
                          </span>
                          {booking.slot?.location && (
                            <span className="text-xs text-muted-foreground">
                              {booking.slot.location}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          <Droplet className="h-3 w-3 mr-1 text-destructive" />
                          {booking.donor?.blood_type || "-"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {booking.donor?.profile?.phone ? (
                          <a 
                            href={`tel:${booking.donor.profile.phone}`}
                            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                          >
                            <Phone className="h-3 w-3" />
                            {booking.donor.profile.phone}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={config.variant}>{config.label}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {status === "confirmed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateBookingStatus(booking.id, "checked_in")}
                              disabled={isUpdating}
                            >
                              <UserCheck className="h-4 w-4 mr-1" />
                              Check-in
                            </Button>
                          )}
                          {status === "checked_in" && (
                            <>
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => goToRegisterDonation(booking)}
                                disabled={isUpdating}
                              >
                                <Droplet className="h-4 w-4 mr-1" />
                                Registar
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => updateBookingStatus(booking.id, "no_show")}
                                disabled={isUpdating}
                                className="text-destructive hover:text-destructive"
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                          {status === "completed" && (
                            <CheckCircle className="h-5 w-5 text-primary" />
                          )}
                          {status === "no_show" && (
                            <span className="text-xs text-muted-foreground">Ausente</span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
