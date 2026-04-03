import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { bloodTypeSchema, citySchema, addressSchema, phoneSchema, sanitizeString } from "@/lib/validations";
import { PhoneInput } from "@/components/ui/phone-input";
import { DonorDonationHistory } from "./DonorDonationHistory";

interface EditDonorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  donor: any;
  onSuccess: () => void;
}

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

// Edit schema - most fields are optional since we're updating
const editDonorSchema = z.object({
  blood_type: bloodTypeSchema,
  date_of_birth: z.string().min(1, "Data de nascimento é obrigatória"),
  gender: z.enum(["male", "female"], {
    errorMap: () => ({ message: "Gênero inválido" }),
  }),
  city: citySchema,
  address: addressSchema,
  phone: phoneSchema,
  profession: z.string().max(100, "Profissão muito longa").optional(),
});

type EditDonorInput = z.infer<typeof editDonorSchema>;

export function EditDonorDialog({ open, onOpenChange, donor, onSuccess }: EditDonorDialogProps) {
  const form = useForm<EditDonorInput>({
    resolver: zodResolver(editDonorSchema),
    defaultValues: {
      blood_type: donor?.blood_type || "",
      date_of_birth: donor?.date_of_birth || "",
      gender: donor?.gender || "",
      city: donor?.city || "",
      address: donor?.address || "",
      phone: donor?.profiles?.phone || "",
      profession: donor?.profession || "",
    },
  });

  // Reset form when donor changes
  useEffect(() => {
    if (donor) {
      form.reset({
        blood_type: donor.blood_type || "",
        date_of_birth: donor.date_of_birth || "",
        gender: donor.gender || "",
        city: donor.city || "",
        address: donor.address || "",
        phone: donor.profiles?.phone || "",
        profession: donor.profession || "",
      });
    }
  }, [donor, form]);

  const handleSubmit = async (data: EditDonorInput) => {
    try {
      // Update donor info
      const { error: donorError } = await supabase
        .from("donors")
        .update({
          blood_type: data.blood_type,
          date_of_birth: data.date_of_birth,
          gender: data.gender,
          city: sanitizeString(data.city),
          address: data.address ? sanitizeString(data.address) : null,
          profession: data.profession ? sanitizeString(data.profession) : null,
        })
        .eq("id", donor.id);

      if (donorError) throw donorError;

      // Update profile phone
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ phone: data.phone || null })
        .eq("id", donor.user_id);

      if (profileError) throw profileError;

      toast.success("Doador atualizado com sucesso!");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating donor:", error);
      toast.error("Erro ao atualizar doador: " + error.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar Doador - {donor?.profiles?.full_name}</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="info" className="w-full">
          <TabsList className="w-full">
            <TabsTrigger value="info" className="flex-1">Dados</TabsTrigger>
            <TabsTrigger value="history" className="flex-1">Histórico de Doações</TabsTrigger>
          </TabsList>

          <TabsContent value="info">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefone</FormLabel>
                        <FormControl>
                          <PhoneInput
                            value={field.value}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="blood_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tipo Sanguíneo</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {BLOOD_TYPES.map((type) => (
                              <SelectItem key={type} value={type}>
                                {type}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="date_of_birth"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data de Nascimento</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gênero</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="male">Masculino</SelectItem>
                            <SelectItem value="female">Feminino</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cidade</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="profession"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Profissão</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex: Engenheiro, Professor..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel>Endereço</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting ? "Salvando..." : "Salvar"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="history">
            <div className="py-2">
              <p className="text-xs text-muted-foreground mb-3">
                Histórico completo de doações deste doador, incluindo doações realizadas noutras instituições.
              </p>
              {donor?.id && <DonorDonationHistory donorId={donor.id} />}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
