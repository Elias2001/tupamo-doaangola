import { useState } from "react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { Plus, Calendar, Users, Trash2, Clock, MapPin, Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAppointmentSlots, useDeleteSlot, useSlotBookings, AppointmentSlot } from "@/hooks/useAppointmentSlots";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { CreateSlotDialog } from "./CreateSlotDialog";
import { ListSkeleton } from "@/components/ui/skeletons";

export function SlotManagement() {
  const { userOrganization } = useUserOrganization();
  const organizationId = userOrganization?.organization_id;
  
  const { data: slots = [], isLoading } = useAppointmentSlots(organizationId);
  const deleteSlot = useDeleteSlot();
  
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [slotToDelete, setSlotToDelete] = useState<AppointmentSlot | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  const handleDeleteSlot = async () => {
    if (!slotToDelete) return;
    await deleteSlot.mutateAsync(slotToDelete.id);
    setSlotToDelete(null);
  };

  if (!organizationId) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center">
            <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg mb-2">Organização não selecionada</h3>
            <p className="text-muted-foreground">
              Você precisa estar associado a uma organização para gerenciar horários.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return <ListSkeleton items={5} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Horários de Atendimento</h2>
          <p className="text-sm text-muted-foreground">
            Gerencie os slots de agendamento para doações
          </p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Horário
        </Button>
      </div>

      {slots.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold text-lg mb-2">Nenhum horário cadastrado</h3>
              <p className="text-muted-foreground mb-4">
                Crie horários para que os doadores possam agendar suas doações.
              </p>
              <Button onClick={() => setCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeiro Horário
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Horário</TableHead>
                  <TableHead>Local</TableHead>
                  <TableHead>Agendamentos</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {slots.map((slot) => {
                  const available = slot.max_capacity - slot.current_bookings;
                  const isFull = available === 0;

                  return (
                    <TableRow key={slot.id}>
                      <TableCell className="font-medium">
                        {format(new Date(slot.date), "EEE, d MMM", { locale: pt })}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                          {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {slot.location ? (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="max-w-[150px] truncate">{slot.location}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{slot.current_bookings}/{slot.max_capacity}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={isFull ? "secondary" : "default"}>
                          {isFull ? "Esgotado" : `${available} vagas`}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSelectedSlotId(slot.id === selectedSlotId ? null : slot.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setSlotToDelete(slot)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Bookings for selected slot */}
      {selectedSlotId && (
        <SlotBookingsCard slotId={selectedSlotId} onClose={() => setSelectedSlotId(null)} />
      )}

      {/* Create Slot Dialog */}
      <CreateSlotDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        organizationId={organizationId}
        organizationName={userOrganization?.organization_name}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!slotToDelete} onOpenChange={() => setSlotToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover Horário</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover este horário?
              {slotToDelete && slotToDelete.current_bookings > 0 && (
                <span className="block mt-2 text-destructive font-medium">
                  Atenção: {slotToDelete.current_bookings} agendamento(s) serão cancelados.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteSlot}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SlotBookingsCard({ slotId, onClose }: { slotId: string; onClose: () => void }) {
  const { data: bookings = [], isLoading } = useSlotBookings(slotId);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg">Agendamentos deste Horário</CardTitle>
          <CardDescription>{bookings.length} doador(es) agendado(s)</CardDescription>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Fechar
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-muted-foreground text-center py-4">Carregando...</p>
        ) : bookings.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">
            Nenhum agendamento para este horário
          </p>
        ) : (
          <ScrollArea className="h-[200px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Doador</TableHead>
                  <TableHead>Tipo Sanguíneo</TableHead>
                  <TableHead>Contato</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings.map((booking) => (
                  <TableRow key={booking.id}>
                    <TableCell className="font-medium">
                      {booking.donor?.profiles?.full_name || "N/A"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{booking.donor?.blood_type}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {booking.donor?.profiles?.phone || booking.donor?.profiles?.email || "-"}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          booking.status === "confirmed" ? "default" :
                          booking.status === "completed" ? "secondary" :
                          "destructive"
                        }
                      >
                        {booking.status === "confirmed" ? "Confirmado" :
                         booking.status === "completed" ? "Concluído" :
                         booking.status === "no_show" ? "Não compareceu" :
                         "Cancelado"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
