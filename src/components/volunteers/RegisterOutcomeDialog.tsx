import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CheckCircle, XCircle, Clock, FileText } from "lucide-react";

// Validation schema for outcome registration
const outcomeSchema = z.object({
  outcome: z.enum(["donated", "no_show", "deferred"], {
    required_error: "Selecione um resultado",
    invalid_type_error: "Resultado inválido",
  }),
  notes: z.string()
    .trim()
    .max(500, "Notas devem ter menos de 500 caracteres")
    .optional()
    .or(z.literal("")),
});

type OutcomeInput = z.infer<typeof outcomeSchema>;

interface RegisterOutcomeDialogProps {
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

export function RegisterOutcomeDialog({
  open,
  onOpenChange,
  volunteer,
  onSuccess,
}: RegisterOutcomeDialogProps) {
  const [loading, setLoading] = useState(false);

  const form = useForm<OutcomeInput>({
    resolver: zodResolver(outcomeSchema),
    defaultValues: {
      outcome: undefined,
      notes: "",
    },
  });

  const handleSubmit = async (data: OutcomeInput) => {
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

      // Map outcome to valid status: donated, cancelled, or keep confirmed for deferred
      const statusMap: Record<string, string> = {
        donated: "donated",
        no_show: "cancelled",
        deferred: "confirmed", // Keep as confirmed, just record the outcome
      };
      
      const { error } = await supabase
        .from("request_volunteers")
        .update({
          status: statusMap[data.outcome] || "confirmed",
          outcome: data.outcome,
          hospital_notes: data.notes || null,
        })
        .eq("id", volunteer.id);

      if (error) throw error;

      // Notify family member about donation completion
      if (volunteerData?.request_id && data.outcome === "donated") {
        // Check if request is now completed
        const { data: allVolunteers } = await supabase
          .from("request_volunteers")
          .select("outcome")
          .eq("request_id", volunteerData.request_id);

        const { data: request } = await supabase
          .from("hospital_requests")
          .select("quantity_needed")
          .eq("id", volunteerData.request_id)
          .single();

        const donatedCount = (allVolunteers?.filter(v => v.outcome === "donated").length || 0) + 1;
        const volumeDonated = donatedCount * 450;
        const isCompleted = request && volumeDonated >= request.quantity_needed;

        // Send appropriate notification
        const updateType = isCompleted ? "request_completed" : "donation_completed";
        
        supabase.functions.invoke("notify-family-update", {
          body: {
            request_id: volunteerData.request_id,
            update_type: updateType,
          },
        }).catch((err) => console.error("Error notifying family:", err));
      }

      const outcomeMessages: Record<string, string> = {
        donated: "Doação registada com sucesso! O histórico do doador foi atualizado.",
        no_show: "Ausência registada.",
        deferred: "Doação adiada registada.",
      };

      toast.success(outcomeMessages[data.outcome] || "Resultado registado!");
      onOpenChange(false);
      form.reset();
      onSuccess();
    } catch (error: any) {
      console.error("Error registering outcome:", error);
      toast.error("Erro ao registar resultado");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Registar Resultado da Doação
          </DialogTitle>
          <DialogDescription>
            Registar o desfecho da doação de {volunteer?.donor?.profile?.full_name || "doador"}.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="outcome"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Resultado</FormLabel>
                  <FormControl>
                    <RadioGroup 
                      value={field.value} 
                      onValueChange={field.onChange} 
                      className="space-y-3"
                    >
                      <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
                        <RadioGroupItem value="donated" id="donated" />
                        <label htmlFor="donated" className="flex items-center gap-2 cursor-pointer flex-1">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                          <div>
                            <div className="font-medium">Doou com Sucesso</div>
                            <div className="text-sm text-muted-foreground">A doação foi realizada. O histórico será atualizado.</div>
                          </div>
                        </label>
                      </div>
                      
                      <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
                        <RadioGroupItem value="no_show" id="no_show" />
                        <label htmlFor="no_show" className="flex items-center gap-2 cursor-pointer flex-1">
                          <XCircle className="h-5 w-5 text-destructive" />
                          <div>
                            <div className="font-medium">Não Compareceu</div>
                            <div className="text-sm text-muted-foreground">O doador não apareceu no horário agendado.</div>
                          </div>
                        </label>
                      </div>
                      
                      <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
                        <RadioGroupItem value="deferred" id="deferred" />
                        <label htmlFor="deferred" className="flex items-center gap-2 cursor-pointer flex-1">
                          <Clock className="h-5 w-5 text-yellow-600" />
                          <div>
                            <div className="font-medium">Adiado</div>
                            <div className="text-sm text-muted-foreground">A doação foi adiada por motivo médico ou outro.</div>
                          </div>
                        </label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notas (Opcional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Ex: Doou 450ml, sem complicações..."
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
                {loading ? "Registando..." : "Registar Resultado"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
