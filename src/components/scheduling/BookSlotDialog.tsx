import { useState } from "react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { CalendarCheck, X, AlertCircle, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { AppointmentSlot, useBookSlot, useCancelBooking, AppointmentBooking } from "@/hooks/useAppointmentSlots";

interface BookSlotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slot: AppointmentSlot | null;
}

export function BookSlotDialog({ open, onOpenChange, slot }: BookSlotDialogProps) {
  const [notes, setNotes] = useState("");
  const bookSlot = useBookSlot();

  const handleBook = async () => {
    if (!slot) return;

    await bookSlot.mutateAsync({
      slotId: slot.id,
      notes: notes || undefined,
    });

    setNotes("");
    onOpenChange(false);
  };

  if (!slot) return null;

  const available = slot.max_capacity - slot.current_bookings;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarCheck className="h-5 w-5 text-primary" />
            Confirmar Agendamento
          </DialogTitle>
          <DialogDescription>
            Confirme os detalhes do seu agendamento de doação
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border p-4 space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Data</span>
              <span className="font-medium">
                {format(new Date(slot.date), "EEEE, d 'de' MMMM", { locale: pt })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Horário</span>
              <span className="font-medium">
                {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
              </span>
            </div>
            {slot.organization && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Local</span>
                <span className="font-medium text-right">
                  {slot.organization.name}
                  {slot.location && <><br /><span className="text-sm text-muted-foreground">{slot.location}</span></>}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vagas disponíveis</span>
              <span className="font-medium text-green-600">{available}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="booking-notes">Observações (opcional)</Label>
            <Textarea
              id="booking-notes"
              placeholder="Alguma informação importante que deseja compartilhar..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <p className="text-sm text-amber-800 dark:text-amber-200">
              Lembre-se de se alimentar bem e beber bastante água antes da doação.
              Traga um documento de identificação.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleBook} disabled={bookSlot.isPending}>
            {bookSlot.isPending ? "Agendando..." : "Confirmar Agendamento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface CancelBookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: AppointmentBooking | null;
}

export function CancelBookingDialog({ open, onOpenChange, booking }: CancelBookingDialogProps) {
  const [reason, setReason] = useState("");
  const cancelBooking = useCancelBooking();

  const handleCancel = async () => {
    if (!booking) return;

    await cancelBooking.mutateAsync({
      bookingId: booking.id,
      reason: reason || undefined,
    });

    setReason("");
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancelar Agendamento</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja cancelar este agendamento? Esta ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2">
          <Label htmlFor="cancel-reason">Motivo do cancelamento (opcional)</Label>
          <Textarea
            id="cancel-reason"
            placeholder="Informe o motivo do cancelamento..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel>Voltar</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleCancel}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {cancelBooking.isPending ? "Cancelando..." : "Cancelar Agendamento"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface BookingSuccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slot: AppointmentSlot | null;
}

export function BookingSuccessDialog({ open, onOpenChange, slot }: BookingSuccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px] text-center">
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center">
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
          <DialogHeader className="text-center">
            <DialogTitle>Agendamento Confirmado!</DialogTitle>
            <DialogDescription>
              Sua doação foi agendada com sucesso.
            </DialogDescription>
          </DialogHeader>

          {slot && (
            <div className="rounded-lg border p-4 w-full text-left space-y-2">
              <p className="text-sm">
                <span className="text-muted-foreground">Data:</span>{" "}
                <span className="font-medium">
                  {format(new Date(slot.date), "d 'de' MMMM", { locale: pt })}
                </span>
              </p>
              <p className="text-sm">
                <span className="text-muted-foreground">Horário:</span>{" "}
                <span className="font-medium">
                  {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                </span>
              </p>
              {slot.organization && (
                <p className="text-sm">
                  <span className="text-muted-foreground">Local:</span>{" "}
                  <span className="font-medium">{slot.organization.name}</span>
                </p>
              )}
            </div>
          )}

          <p className="text-sm text-muted-foreground">
            Você receberá um lembrete antes da sua doação.
          </p>
        </div>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)} className="w-full">
            Entendido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
