import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Calendar, CheckCircle } from "lucide-react";
import { DateTimePicker } from "@/components/ui/datetime-picker";

// Validation schema for scheduling volunteers
const scheduleSchema = z.object({
  scheduledDate: z.date()
    .optional()
    .refine((date) => !date || date > new Date(), {
      message: "Data deve ser no futuro",
    }),
  notes: z.string()
    .trim()
    .max(500, "Notas devem ter menos de 500 caracteres")
    .optional()
    .or(z.literal("")),
});

type ScheduleInput = z.infer<typeof scheduleSchema>;

interface ScheduleVolunteerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  volunteer: {
    id: string;
    donor: {
      profile: {
        full_name: string;
      };
    };
  } | null;
  onSuccess: () => void;
}

export function ScheduleVolunteerDialog({
  open,
  onOpenChange,
  volunteer,
  onSuccess,
}: ScheduleVolunteerDialogProps) {
  const [loading, setLoading] = useState(false);

  const form = useForm<ScheduleInput>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      scheduledDate: undefined,
      notes: "",
    },
  });

  const handleSubmit = async (data: ScheduleInput) => {
    if (!volunteer) return;

    setLoading(true);
    try {
      // Get the request_id from the volunteer
      const { data: volunteerData, error: fetchError } = await supabase
        .from("request_volunteers")
        .select("request_id")
        .eq("id", volunteer.id)
        .single();

      if (fetchError) throw fetchError;

      const { error } = await supabase
        .from("request_volunteers")
        .update({
          status: "confirmed",
          scheduled_date: data.scheduledDate ? data.scheduledDate.toISOString() : null,
          hospital_notes: data.notes || null,
        })
        .eq("id", volunteer.id);

      if (error) throw error;

      // Notify family member about the new volunteer (fire and forget)
      if (volunteerData?.request_id) {
        supabase.functions.invoke("notify-family-update", {
          body: {
            request_id: volunteerData.request_id,
            update_type: "volunteer_confirmed",
          },
        }).catch((err) => console.error("Error notifying family:", err));
      }

      toast.success("Doação confirmada! O doador será notificado.");
      onOpenChange(false);
      form.reset();
      onSuccess();
    } catch (error: any) {
      console.error("Error scheduling volunteer:", error);
      toast.error("Erro ao confirmar doação");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Confirmar e Agendar Doação
          </DialogTitle>
          <DialogDescription>
            Confirme a participação de {volunteer?.donor?.profile?.full_name || "doador"} e agende a doação.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="scheduledDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Data e Hora do Agendamento</FormLabel>
                  <FormControl>
                    <DateTimePicker
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Selecionar data e hora"
                      minDate={new Date()}
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground">
                    Opcional. Se não definir, o doador será notificado de que entrarão em contacto para agendar.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notas / Instruções</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Ex: Trazer documento de identificação, comparecer em jejum..."
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                <CheckCircle className="h-4 w-4 mr-2" />
                {loading ? "Confirmando..." : "Confirmar Doação"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
