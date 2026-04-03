import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { donorRegistrationSchema, type DonorRegistrationInput, sanitizeString } from "@/lib/validations";
import { PhoneInput } from "@/components/ui/phone-input";
import { User, MapPin, Heart, Phone, FileCheck, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { DateOfBirthPicker } from "@/components/ui/date-of-birth-picker";
import { toISODateString, parseDate } from "@/lib/dateUtils";

interface DonorRegistrationWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const STEPS = [
  { id: 1, title: "Dados Pessoais", icon: User },
  { id: 2, title: "Localização", icon: MapPin },
  { id: 3, title: "Saúde", icon: Heart },
  { id: 4, title: "Emergência", icon: Phone },
  { id: 5, title: "Termos", icon: FileCheck },
];

export function DonorRegistrationWizard({ open, onOpenChange, onSuccess }: DonorRegistrationWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const form = useForm<DonorRegistrationInput>({
    resolver: zodResolver(donorRegistrationSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      date_of_birth: "",
      gender: undefined,
      city: "",
      address: "",
      blood_type: undefined,
      weight_kg: undefined,
      has_chronic_conditions: false,
      chronic_conditions_notes: "",
      current_medications: "",
      emergency_contact_name: "",
      emergency_contact_phone: "",
      terms_accepted: false,
      notification_consent: true,
    },
    mode: "onChange",
  });

  const hasChronicConditions = form.watch("has_chronic_conditions");

  const validateStep = async (step: number): Promise<boolean> => {
    let fieldsToValidate: (keyof DonorRegistrationInput)[] = [];
    
    switch (step) {
      case 1:
        fieldsToValidate = ["full_name", "email", "phone", "date_of_birth", "gender"];
        break;
      case 2:
        fieldsToValidate = ["city", "address"];
        break;
      case 3:
        fieldsToValidate = ["blood_type", "weight_kg", "has_chronic_conditions"];
        break;
      case 4:
        fieldsToValidate = ["emergency_contact_name", "emergency_contact_phone"];
        break;
      case 5:
        fieldsToValidate = ["terms_accepted"];
        break;
    }
    
    const result = await form.trigger(fieldsToValidate);
    return result;
  };

  const nextStep = async () => {
    const isValid = await validateStep(currentStep);
    if (isValid && currentStep < 5) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async (data: DonorRegistrationInput) => {
    setLoading(true);

    try {
      // Generate temporary password
      const tempPassword = Math.random().toString(36).slice(-8) + "A1!";

      // Use edge function to create user (doesn't change admin's session)
      const response = await supabase.functions.invoke("create-user", {
        body: {
          email: data.email,
          password: tempPassword,
          full_name: sanitizeString(data.full_name),
          phone: data.phone || undefined,
          roles: ["donor"],
          // Donor-specific fields
          create_donor: true,
          blood_type: data.blood_type || "O+",
          date_of_birth: data.date_of_birth,
          gender: data.gender,
          city: sanitizeString(data.city),
          address: data.address ? sanitizeString(data.address) : undefined,
          weight_kg: data.weight_kg || undefined,
          has_chronic_conditions: data.has_chronic_conditions,
          chronic_conditions_notes: data.chronic_conditions_notes || undefined,
          emergency_contact_name: data.emergency_contact_name ? sanitizeString(data.emergency_contact_name) : undefined,
          emergency_contact_phone: data.emergency_contact_phone || undefined,
          terms_accepted: true,
          notification_consent: data.notification_consent,
        },
      });

      if (response.error) {
        throw new Error(response.error.message || "Erro ao criar doador");
      }

      if (response.data?.error) {
        throw new Error(response.data.error);
      }

      toast.success("Doador cadastrado com sucesso! Senha temporária enviada por email.");
      form.reset();
      setCurrentStep(1);
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error adding donor:", error);
      toast.error("Erro ao cadastrar doador: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const progress = (currentStep / STEPS.length) * 100;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-lg lg:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Cadastro de Doador</DialogTitle>
        </DialogHeader>

        {/* Progress indicator */}
        <div className="space-y-4">
          <Progress value={progress} className="h-2" />
          
          <div className="flex justify-between">
            {STEPS.map((step) => {
              const Icon = step.icon;
              const isActive = step.id === currentStep;
              const isCompleted = step.id < currentStep;
              
              return (
                <div
                  key={step.id}
                  className={cn(
                    "flex flex-col items-center gap-1 text-xs",
                    isActive && "text-primary font-medium",
                    isCompleted && "text-primary",
                    !isActive && !isCompleted && "text-muted-foreground"
                  )}
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors",
                      isActive && "border-primary bg-primary text-primary-foreground",
                      isCompleted && "border-primary bg-primary/20 text-primary",
                      !isActive && !isCompleted && "border-muted-foreground/30"
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="hidden sm:block">{step.title}</span>
                </div>
              );
            })}
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Step 1: Personal Data */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <h3 className="font-medium text-lg">Dados Pessoais</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="full_name"
                    render={({ field }) => (
                      <FormItem className="col-span-full">
                        <FormLabel>Nome Completo *</FormLabel>
                        <FormControl>
                          <Input placeholder="Digite seu nome completo" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email *</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="seu@email.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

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
                    name="date_of_birth"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data de Nascimento *</FormLabel>
                        <FormControl>
                          <DateOfBirthPicker
                            value={parseDate(field.value) || undefined}
                            onChange={(date) => field.onChange(date ? toISODateString(date) : "")}
                            minAge={18}
                            maxAge={65}
                          />
                        </FormControl>
                        <FormDescription>Doador deve ter entre 18 e 65 anos</FormDescription>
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
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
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
              </div>
            )}

            {/* Step 2: Location */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <h3 className="font-medium text-lg">Localização</h3>
                <div className="grid grid-cols-1 gap-4">
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cidade *</FormLabel>
                        <FormControl>
                          <Input placeholder="Sua cidade" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Endereço</FormLabel>
                        <FormControl>
                          <Input placeholder="Rua, número, bairro..." {...field} />
                        </FormControl>
                        <FormDescription>
                          Usado para encontrar campanhas próximas a você
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            )}

            {/* Step 3: Health Info */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <h3 className="font-medium text-lg">Informações de Saúde</h3>
                <p className="text-sm text-muted-foreground">
                  Estas informações são auto-declaradas e serão confirmadas no hospital.
                </p>
                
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
                              <SelectValue placeholder="Selecione ou deixe em branco" />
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
                        <FormDescription>
                          Se não souber, deixe em branco - será determinado no hospital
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
                            onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormDescription>Mínimo de 50kg para doar</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="has_chronic_conditions"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Possuo condições crônicas de saúde</FormLabel>
                        <FormDescription>
                          Ex: diabetes, hipertensão, doenças cardíacas, etc.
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
                        <FormLabel>Descreva suas condições</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Liste suas condições de saúde..."
                            className="resize-none"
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
                  name="current_medications"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Medicações em uso</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Liste medicamentos que você toma regularmente (ou deixe em branco se não usar)"
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {/* Step 4: Emergency Contact */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <h3 className="font-medium text-lg">Contato de Emergência</h3>
                <p className="text-sm text-muted-foreground">
                  Informe um contato para caso de emergência durante a doação.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="emergency_contact_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome do Contato</FormLabel>
                        <FormControl>
                          <Input placeholder="Nome completo" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="emergency_contact_phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefone do Contato</FormLabel>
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
                </div>
              </div>
            )}

            {/* Step 5: Terms */}
            {currentStep === 5 && (
              <div className="space-y-4">
                <h3 className="font-medium text-lg">Termos e Consentimento</h3>
                
                <div className="rounded-md border p-4 bg-muted/50 max-h-48 overflow-y-auto text-sm">
                  <h4 className="font-medium mb-2">Termos de Uso e Política de Privacidade</h4>
                  <p className="text-muted-foreground mb-2">
                    Ao se cadastrar como doador, você concorda com os seguintes termos:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    <li>Suas informações serão usadas apenas para gerenciar doações de sangue</li>
                    <li>Seus dados de saúde são confidenciais e serão verificados pelo hospital</li>
                    <li>Você pode solicitar a exclusão dos seus dados a qualquer momento</li>
                    <li>Poderemos entrar em contato para campanhas de doação (se autorizado)</li>
                    <li>As informações fornecidas são verdadeiras e de sua responsabilidade</li>
                  </ul>
                </div>

                <FormField
                  control={form.control}
                  name="terms_accepted"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          Li e aceito os termos de uso e política de privacidade *
                        </FormLabel>
                      </div>
                    </FormItem>
                  )}
                />
                {form.formState.errors.terms_accepted && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.terms_accepted.message}
                  </p>
                )}

                <FormField
                  control={form.control}
                  name="notification_consent"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          Autorizo o contato para campanhas de doação
                        </FormLabel>
                        <FormDescription>
                          Você receberá notificações sobre campanhas e pedidos urgentes
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />

                {/* Summary */}
                <div className="rounded-md border p-4 space-y-2">
                  <h4 className="font-medium">Resumo do Cadastro</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Nome:</span>{" "}
                      {form.getValues("full_name") || "-"}
                    </div>
                    <div>
                      <span className="text-muted-foreground">Email:</span>{" "}
                      {form.getValues("email") || "-"}
                    </div>
                    <div>
                      <span className="text-muted-foreground">Cidade:</span>{" "}
                      {form.getValues("city") || "-"}
                    </div>
                    <div>
                      <span className="text-muted-foreground">Tipo Sanguíneo:</span>{" "}
                      {form.getValues("blood_type") || "A determinar"}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex justify-between pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={currentStep === 1 ? () => onOpenChange(false) : prevStep}
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                {currentStep === 1 ? "Cancelar" : "Voltar"}
              </Button>

              {currentStep < 5 ? (
                <Button type="button" onClick={nextStep}>
                  Próximo
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              ) : (
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Cadastrando...
                    </>
                  ) : (
                    "Finalizar Cadastro"
                  )}
                </Button>
              )}
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
