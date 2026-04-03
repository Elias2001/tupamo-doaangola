import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { DatePicker } from "@/components/ui/date-picker";
import { toISODateString, parseDate } from "@/lib/dateUtils";

// Validation schema for stock editing
const editStockSchema = z.object({
  quantity_ml: z.coerce
    .number()
    .int("Quantidade deve ser um número inteiro")
    .min(1, "Quantidade mínima é 1ml")
    .max(50000, "Quantidade máxima é 50000ml"),
  location: z.string()
    .trim()
    .min(2, "Local deve ter pelo menos 2 caracteres")
    .max(200, "Local deve ter menos de 200 caracteres"),
  expiry_date: z.string()
    .min(1, "Data de validade é obrigatória"),
  status: z.enum(["available", "reserved", "expired", "used"], {
    errorMap: () => ({ message: "Status inválido" }),
  }),
  notes: z.string()
    .trim()
    .max(500, "Observações devem ter menos de 500 caracteres")
    .optional()
    .or(z.literal("")),
});

type EditStockInput = z.infer<typeof editStockSchema>;

interface EditStockDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stock: any;
  onSuccess: () => void;
}

export function EditStockDialog({ open, onOpenChange, stock, onSuccess }: EditStockDialogProps) {
  const [loading, setLoading] = useState(false);

  const form = useForm<EditStockInput>({
    resolver: zodResolver(editStockSchema),
    defaultValues: {
      quantity_ml: 0,
      location: "",
      expiry_date: "",
      status: "available",
      notes: "",
    },
  });

  useEffect(() => {
    if (stock) {
      form.reset({
        quantity_ml: stock.quantity_ml || 0,
        location: stock.location || "",
        expiry_date: stock.expiry_date || "",
        status: stock.status || "available",
        notes: stock.notes || "",
      });
    }
  }, [stock, form]);

  const handleSubmit = async (data: EditStockInput) => {
    setLoading(true);

    try {
      const { error } = await supabase
        .from("blood_stock")
        .update({
          quantity_ml: data.quantity_ml,
          location: data.location,
          expiry_date: data.expiry_date,
          status: data.status,
          notes: data.notes || null,
        })
        .eq("id", stock.id);

      if (error) throw error;

      toast.success("Estoque atualizado com sucesso!");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating stock:", error);
      toast.error("Erro ao atualizar estoque: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">Editar Estoque - {stock?.blood_type}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-3 sm:space-y-4">
            <FormField
              control={form.control}
              name="quantity_ml"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quantidade (ml)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="1"
                      max="50000"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Localização</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="expiry_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Data de Validade</FormLabel>
                  <FormControl>
                    <DatePicker
                      value={parseDate(field.value) || undefined}
                      onChange={(date) => field.onChange(date ? toISODateString(date) : "")}
                      minDate={new Date()}
                      placeholder="Selecionar data de validade"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="available">Disponível</SelectItem>
                      <SelectItem value="reserved">Reservado</SelectItem>
                      <SelectItem value="expired">Expirado</SelectItem>
                      <SelectItem value="used">Usado</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observações</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="flex-col sm:flex-row gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
                Cancelar
              </Button>
              <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                {loading ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
