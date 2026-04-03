import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { AlertTriangle, Send, CheckCircle2, Copy, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Constants, Database } from "@/integrations/supabase/types";
import { z } from "zod";
import { hospitalNameSchema, phoneSchema, emailSchema, notesSchema, sanitizeString } from "@/lib/validations";
import { PhoneInput } from "@/components/ui/phone-input";
import { useSecureForm } from "@/hooks/useSecureForm";
import { HospitalSelector } from "@/components/requests/HospitalSelector";

// Schema for the public family request form
const publicRequestSchema = z.object({
  patient_name: z.string().trim().max(100, "Nome deve ter menos de 100 caracteres").optional().or(z.literal("")),
  hospital_name: hospitalNameSchema,
  blood_type: z.string().optional().or(z.literal("")),
  urgency: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  contact_phone: phoneSchema,
  contact_email: emailSchema.optional().or(z.literal("")),
  reason: notesSchema,
  terms_accepted: z.boolean().refine((val) => val === true, {
    message: "Você deve aceitar os termos de responsabilidade",
  }),
}).refine((data) => data.contact_phone || data.contact_email, {
  message: "Informe pelo menos um contacto (telefone ou email)",
  path: ["contact_phone"],
});

type PublicRequestInput = z.infer<typeof publicRequestSchema>;

export default function RequestDonation() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [trackingCode, setTrackingCode] = useState<string | null>(null);
  const [selectedHospitalData, setSelectedHospitalData] = useState<{
    city?: string;
    latitude?: number | null;
    longitude?: number | null;
  } | null>(null);

  const form = useForm<PublicRequestInput>({
    resolver: zodResolver(publicRequestSchema),
    defaultValues: {
      patient_name: "",
      hospital_name: "",
      blood_type: "",
      urgency: "medium",
      contact_phone: "",
      contact_email: "",
      reason: "",
      terms_accepted: false,
    },
  });

  // Rate limiting: max 3 submissions per 5 minutes
  const { handleSubmit: secureSubmit, getRateLimitStatus } = useSecureForm({
    schema: publicRequestSchema,
    rateLimit: {
      maxAttempts: 3,
      windowMs: 5 * 60 * 1000, // 5 minutes
    },
    onSuccess: async (data) => {
      setLoading(true);
      
      const insertData: Database["public"]["Tables"]["hospital_requests"]["Insert"] = {
        hospital_name: sanitizeString(data.hospital_name),
        blood_type: data.blood_type && data.blood_type !== "unknown" 
          ? data.blood_type as Database["public"]["Enums"]["blood_type"]
          : "O+" as Database["public"]["Enums"]["blood_type"],
        patient_name: data.patient_name ? sanitizeString(data.patient_name) : null,
        urgency: data.urgency as Database["public"]["Enums"]["urgency_level"],
        contact_phone: data.contact_phone || null,
        contact_email: data.contact_email || null,
        contact_info: data.contact_email || data.contact_phone || null,
        reason: data.reason ? sanitizeString(data.reason) : null,
        source: "family" as Database["public"]["Enums"]["request_source"],
        terms_accepted: true,
        submitted_by: null,
        status: "pending",
        quantity_needed: 450,
        created_by: null,
        // Include location data from selected organization
        city: selectedHospitalData?.city || null,
        latitude: selectedHospitalData?.latitude || null,
        longitude: selectedHospitalData?.longitude || null,
      };
      
      const { data: result, error } = await supabase
        .from("hospital_requests")
        .insert(insertData)
        .select("tracking_code")
        .single();

      setLoading(false);

      if (error) {
        console.error("Error submitting request:", error);
        throw new Error("Erro ao submeter solicitação. Tente novamente.");
      }

      setTrackingCode(result?.tracking_code || null);
      setSubmitted(true);
      toast.success("Solicitação enviada com sucesso!");
    },
  });

  const handleFormSubmit = async (data: PublicRequestInput) => {
    await secureSubmit(data);
  };

  const handleNewRequest = () => {
    setSubmitted(false);
    setTrackingCode(null);
    form.reset();
  };

  const copyTrackingCode = () => {
    if (trackingCode) {
      navigator.clipboard.writeText(trackingCode);
      toast.success("Código copiado!");
    }
  };

  if (submitted) {
    return (
      <PublicLayout>
        <div className="max-w-2xl mx-auto">
          <Card className="text-center">
            <CardContent className="py-12 space-y-6">
              <div className="flex justify-center">
                <div className="h-20 w-20 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
                  <CheckCircle2 className="h-10 w-10 text-green-600" />
                </div>
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-foreground">Solicitação Enviada!</h2>
                <p className="text-muted-foreground max-w-md mx-auto">
                  A sua solicitação foi registada com sucesso. O hospital indicado irá analisar 
                  e validar as informações.
                </p>
              </div>

              {trackingCode && (
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-6 max-w-sm mx-auto">
                  <p className="text-sm text-muted-foreground mb-2">Código de Acompanhamento:</p>
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-2xl font-mono font-bold text-primary">{trackingCode}</span>
                    <Button variant="ghost" size="icon" onClick={copyTrackingCode}>
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-3">
                    Guarde este código para acompanhar o estado do seu pedido
                  </p>
                </div>
              )}

              <div className="bg-muted/50 rounded-lg p-4 max-w-md mx-auto">
                <p className="text-sm text-muted-foreground">
                  <strong>Próximos passos:</strong><br />
                  O hospital entrará em contacto. {form.getValues("contact_email") && "Receberá também um email quando o pedido for aprovado ou rejeitado."}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
                <Button variant="outline" onClick={handleNewRequest}>
                  Fazer Nova Solicitação
                </Button>
                <Button asChild>
                  <a href="/track-request">Acompanhar Pedido</a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground">Indicar Necessidade de Doação</h1>
          <p className="text-muted-foreground mt-2">
            Solicite uma doação de sangue para um familiar ou conhecido
          </p>
        </div>

        <Alert className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <AlertTitle className="text-amber-800 dark:text-amber-200">Aviso Importante</AlertTitle>
          <AlertDescription className="text-amber-700 dark:text-amber-300">
            A sua solicitação será analisada pelo hospital indicado. Apenas após validação 
            pela equipa médica é que a necessidade de doação será publicada para os doadores.
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle>Formulário de Solicitação</CardTitle>
            <CardDescription>
              Preencha os dados abaixo. Não é necessário criar conta no sistema.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="patient_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome do Paciente (opcional)</FormLabel>
                        <FormControl>
                          <Input placeholder="Nome do paciente" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="hospital_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Hospital *</FormLabel>
                        <FormControl>
                          <HospitalSelector
                            value={field.value}
                            onChange={(value, orgData) => {
                              field.onChange(value);
                              setSelectedHospitalData(orgData || null);
                            }}
                            placeholder="Selecione ou digite o hospital"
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
                        <FormLabel>Tipo Sanguíneo (opcional)</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione o tipo" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="unknown">Não sei / Qualquer</SelectItem>
                            {Constants.public.Enums.blood_type.map((type) => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="urgency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Urgência</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione a urgência" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="low">Baixa</SelectItem>
                            <SelectItem value="medium">Média</SelectItem>
                            <SelectItem value="high">Alta</SelectItem>
                            <SelectItem value="critical">Crítica</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="contact_phone"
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
                    name="contact_email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="flex items-center gap-2">
                          <Mail className="h-4 w-4" />
                          Email
                        </FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="seu@email.com" {...field} />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          Receberá notificações sobre o estado do pedido
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="reason"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Observações</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Informações adicionais sobre a necessidade..."
                            rows={3}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="terms_accepted"
                  render={({ field }) => (
                    <FormItem className="border rounded-lg p-4 bg-muted/30">
                      <div className="flex items-start space-x-3">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1">
                          <FormLabel className="font-medium cursor-pointer">
                            Aceito os Termos de Responsabilidade
                          </FormLabel>
                          <p className="text-sm text-muted-foreground">
                            Declaro que as informações fornecidas são verdadeiras e que compreendo que 
                            esta solicitação será validada pelo hospital antes de ser publicada.
                          </p>
                          <FormMessage />
                        </div>
                      </div>
                    </FormItem>
                  )}
                />

                {/* Rate limit indicator */}
                {(() => {
                  const status = getRateLimitStatus();
                  if (status.blocked) {
                    return (
                      <Alert variant="destructive" className="border-destructive/50 bg-destructive/10">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          Demasiadas tentativas. Aguarde {status.waitTime} segundos antes de tentar novamente.
                        </AlertDescription>
                      </Alert>
                    );
                  }
                  if (status.remaining < 3) {
                    return (
                      <p className="text-sm text-muted-foreground text-center">
                        {status.remaining} tentativa{status.remaining !== 1 ? 's' : ''} restante{status.remaining !== 1 ? 's' : ''}
                      </p>
                    );
                  }
                  return null;
                })()}

                <Button type="submit" className="w-full" disabled={loading || getRateLimitStatus().blocked}>
                  <Send className="h-4 w-4 mr-2" />
                  {loading ? "A enviar..." : "Enviar Solicitação"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Já tem um código de acompanhamento?{" "}
            <a href="/track-request" className="text-primary hover:underline">
              Acompanhe o seu pedido aqui
            </a>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
