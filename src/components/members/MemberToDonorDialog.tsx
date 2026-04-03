import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Heart, Loader2, User } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface MemberToDonorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: {
    user_id: string;
    profiles?: {
      full_name: string;
      email: string;
      phone?: string | null;
    };
  } | null;
  organizationId: string;
  onSuccess: () => void;
}

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const simplifiedDonorSchema = z.object({
  date_of_birth: z.string().min(1, "Data de nascimento é obrigatória"),
  gender: z.enum(["male", "female"], { required_error: "Selecione o gênero" }),
  city: z.string().min(2, "Cidade é obrigatória"),
  blood_type: z.string().optional(),
  weight_kg: z.coerce.number().min(50, "Peso mínimo de 50kg").optional().or(z.literal("")),
  has_chronic_conditions: z.boolean().default(false),
  chronic_conditions_notes: z.string().optional(),
  terms_accepted: z.boolean().refine((val) => val === true, {
    message: "Você deve aceitar os termos para continuar",
  }),
  notification_consent: z.boolean().default(true),
});

type SimplifiedDonorInput = z.infer<typeof simplifiedDonorSchema>;

export function MemberToDonorDialog({ 
  open, 
  onOpenChange, 
  member, 
  organizationId,
  onSuccess 
}: MemberToDonorDialogProps) {
  const [loading, setLoading] = useState(false);

  const form = useForm<SimplifiedDonorInput>({
    resolver: zodResolver(simplifiedDonorSchema),
    defaultValues: {
      date_of_birth: "",
      gender: undefined,
      city: "",
      blood_type: undefined,
      weight_kg: undefined,
      has_chronic_conditions: false,
      chronic_conditions_notes: "",
      terms_accepted: false,
      notification_consent: true,
    },
    mode: "onChange",
  });

  const hasChronicConditions = form.watch("has_chronic_conditions");

  const handleSubmit = async (data: SimplifiedDonorInput) => {
    if (!member) return;
    
    setLoading(true);

    try {
      // 1. Create donor record
      const donorData = {
        user_id: member.user_id,
        blood_type: (data.blood_type || "O+") as "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-",
        date_of_birth: data.date_of_birth,
        gender: data.gender,
        city: data.city,
        weight_kg: typeof data.weight_kg === "number" ? data.weight_kg : null,
        has_chronic_conditions: data.has_chronic_conditions,
        chronic_conditions_notes: data.chronic_conditions_notes || null,
        terms_accepted_at: new Date().toISOString(),
        notification_consent: data.notification_consent,
        registered_by_organization_id: organizationId,
      };

      const { error: donorError } = await supabase
        .from("donors")
        .insert(donorData);

      if (donorError) {
        throw new Error(donorError.message);
      }

      // 2. Add donor role to user_roles (self-assignment is allowed for donor role)
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({
          user_id: member.user_id,
          role: "donor",
        });

      if (roleError && !roleError.message.includes("duplicate")) {
        console.error("Role assignment error:", roleError);
        // Continue even if role already exists
      }

      toast.success(`${member.profiles?.full_name} agora também é doador!`);
      form.reset();
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error converting to donor:", error);
      toast.error("Erro ao registar como doador: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!member) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            Tornar Doador
          </DialogTitle>
          <DialogDescription>
            Registar este membro como doador no sistema DoaAngola.
          </DialogDescription>
        </DialogHeader>

        {/* Member info */}
        <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
          <Avatar>
            <AvatarFallback className="bg-primary/10 text-primary">
              {member.profiles?.full_name?.slice(0, 2).toUpperCase() || "??"}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">{member.profiles?.full_name}</p>
            <p className="text-sm text-muted-foreground">{member.profiles?.email}</p>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="date_of_birth"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data de Nascimento *</FormLabel>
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
                    <FormLabel>Gênero *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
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
            </div>

            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cidade *</FormLabel>
                  <FormControl>
                    <Input placeholder="Cidade de residência" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="blood_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo Sanguíneo</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Se conhecido" />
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
                    <FormDescription className="text-xs">
                      Deixe em branco se não souber
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="weight_kg"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Peso (kg)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="Ex: 70" 
                        {...field}
                        onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : "")}
                      />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Mínimo de 50kg para doar
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="has_chronic_conditions"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-3">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Possui condições crônicas de saúde</FormLabel>
                    <FormDescription className="text-xs">
                      Ex: diabetes, hipertensão, doenças cardíacas
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />

            {hasChronicConditions && (
              <FormField
                control={form.control}
                name="chronic_conditions_notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descreva as condições</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Liste as condições de saúde..."
                        className="resize-none"
                        rows={2}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="notification_consent"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-3">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Receber notificações de pedidos</FormLabel>
                    <FormDescription className="text-xs">
                      Alertas sobre pedidos urgentes de sangue
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="terms_accepted"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-3 bg-muted/50">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Aceito os termos de doação *</FormLabel>
                    <FormDescription className="text-xs">
                      Confirmo que as informações são verdadeiras e autorizo o uso dos dados para fins de doação de sangue.
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    A registar...
                  </>
                ) : (
                  <>
                    <Heart className="mr-2 h-4 w-4" />
                    Tornar Doador
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
