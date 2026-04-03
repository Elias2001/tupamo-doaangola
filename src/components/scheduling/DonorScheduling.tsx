import { useState } from "react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { Calendar, Clock, MapPin, X, Building2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAvailableSlots, useMyBookings, AppointmentSlot } from "@/hooks/useAppointmentSlots";
import { useOrganizations } from "@/hooks/useOrganizations";
import { SlotCalendar } from "./SlotCalendar";
import { BookSlotDialog, CancelBookingDialog } from "./BookSlotDialog";
import { ListSkeleton, CardSkeleton } from "@/components/ui/skeletons";

export function DonorScheduling() {
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<AppointmentSlot | null>(null);
  const [bookDialogOpen, setBookDialogOpen] = useState(false);
  const [cancelBookingId, setCancelBookingId] = useState<string | null>(null);

  const { data: organizations = [] } = useOrganizations();
  const { data: slots = [], isLoading: slotsLoading } = useAvailableSlots(selectedOrgId);
  const { data: myBookings = [], isLoading: bookingsLoading } = useMyBookings();

  const handleSelectSlot = (slot: AppointmentSlot) => {
    setSelectedSlot(slot);
    setBookDialogOpen(true);
  };

  const activeBookings = myBookings.filter(b => 
    b.status === "confirmed" && 
    b.slot && 
    new Date(b.slot.date) >= new Date()
  );

  const bookingToCancel = myBookings.find(b => b.id === cancelBookingId) || null;

  return (
    <div className="space-y-6">
      {/* My Bookings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Meus Agendamentos
          </CardTitle>
          <CardDescription>
            Visualize e gerencie suas doações agendadas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {bookingsLoading ? (
            <ListSkeleton items={2} />
          ) : activeBookings.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-muted-foreground">
                Você não tem agendamentos ativos. Use o calendário abaixo para agendar sua próxima doação.
              </p>
            </div>
          ) : (
            <ScrollArea className="max-h-[250px]">
              <div className="space-y-3">
                {activeBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between p-4 rounded-lg border bg-card"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-500/30">
                          Confirmado
                        </Badge>
                        <span className="font-medium">
                          {booking.slot && format(new Date(booking.slot.date), "EEEE, d 'de' MMMM", { locale: pt })}
                        </span>
                      </div>
                      {booking.slot && (
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {booking.slot.start_time.slice(0, 5)} - {booking.slot.end_time.slice(0, 5)}
                          </div>
                          {booking.slot.organization && (
                            <div className="flex items-center gap-1">
                              <Building2 className="h-3.5 w-3.5" />
                              {booking.slot.organization.name}
                            </div>
                          )}
                          {booking.slot.location && (
                            <div className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {booking.slot.location}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCancelBookingId(booking.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <X className="h-4 w-4 mr-1" />
                      Cancelar
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Schedule New */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Agendar Nova Doação</h2>
            <p className="text-sm text-muted-foreground">
              Escolha um horário disponível para sua próxima doação
            </p>
          </div>
          
          <Select value={selectedOrgId || "all"} onValueChange={(v) => setSelectedOrgId(v === "all" ? null : v)}>
            <SelectTrigger className="w-full sm:w-[250px]">
              <SelectValue placeholder="Filtrar por hospital" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os hospitais</SelectItem>
              {organizations.map((org) => (
                <SelectItem key={org.id} value={org.id}>
                  {org.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {slotsLoading ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : slots.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-semibold text-lg mb-2">Nenhum horário disponível</h3>
                <p className="text-muted-foreground">
                  {selectedOrgId 
                    ? "Este hospital não possui horários disponíveis no momento."
                    : "Não há horários disponíveis para agendamento no momento."}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <SlotCalendar
            slots={slots}
            onSelectSlot={handleSelectSlot}
            selectedSlot={selectedSlot}
            mode="book"
          />
        )}
      </div>

      {/* Book Dialog */}
      <BookSlotDialog
        open={bookDialogOpen}
        onOpenChange={setBookDialogOpen}
        slot={selectedSlot}
      />

      {/* Cancel Dialog */}
      <CancelBookingDialog
        open={!!cancelBookingId}
        onOpenChange={() => setCancelBookingId(null)}
        booking={bookingToCancel}
      />
    </div>
  );
}
