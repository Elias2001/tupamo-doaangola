import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { donorRegistrationSchema, type DonorRegistrationInput, sanitizeString } from "@/lib/validations";
import { useDonorSearch } from "@/hooks/useDonorSearch";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { ExistingDonorCard } from "./ExistingDonorCard";
import { Search, Loader2 } from "lucide-react";
import { DateOfBirthPicker } from "@/components/ui/date-of-birth-picker";
import { toISODateString, parseDate } from "@/lib/dateUtils";

interface AddDonorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

// Custom hook for debounce
function useDebounceValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

export function AddDonorDialog({ open, onOpenChange, onSuccess }: AddDonorDialogProps) {
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const { searching, foundDonor, searchDonor, clearSearch } = useDonorSearch();
  const { userOrganization } = useUserOrganization();
  
  const debouncedSearch = useDebounceValue(searchInput, 500);

  const form = useForm<DonorRegistrationInput>({
    resolver: zodResolver(donorRegistrationSchema),
    defaultValues: {
      full_name: "",
      email: "",
      phone: "",
      blood_type: undefined,
      date_of_birth: "",
      gender: undefined,
      city: "",
      address: "",
    },
  });

  // Search when debounced value changes
  useEffect(() => {
    if (debouncedSearch.length >= 3) {
      const isEmail = debouncedSearch.includes("@");
      searchDonor(
        isEmail ? debouncedSearch : undefined,
        !isEmail ? debouncedSearch : undefined
      );
    } else {
      clearSearch();
    }
  }, [debouncedSearch]);

  // Reset state when dialog closes
  useEffect(() => {
    if (!open) {
      setShowForm(false);
      setSearchInput("");
      clearSearch();
      form.reset();
    }
  }, [open]);

  const handleRegisterVisit = async () => {
    if (!foundDonor || !userOrganization) {
      toast.error("Erro: Organização não encontrada");
      return;
    }

    setLoading(true);
    try {
      // Check if visit already exists
      const { data: existingVisit } = await supabase
        .from("donor_organization_visits")
        .select("id, visit_count")
        .eq("donor_id", foundDonor.donor_id)
        .eq("organization_id", userOrganization.organization_id)
        .maybeSingle();

      if (existingVisit) {
        // Update visit count
        await supabase
          .from("donor_organization_visits")
          .update({
            visit_count: existingVisit.visit_count + 1,
            last_visit_at: new Date().toISOString(),
          })
          .eq("id", existingVisit.id);

        toast.success("Visita do doador atualizada!");
      } else {
        // Create new visit
        await supabase.from("donor_organization_visits").insert({
          donor_id: foundDonor.donor_id,
          organization_id: userOrganization.organization_id,
          registered_here: false,
        });

        toast.success("Doador associado a este hospital com sucesso!");
      }

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error registering visit:", error);
      toast.error("Erro ao registar visita: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = () => {
    clearSearch();
    setShowForm(true);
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
          organization_id: userOrganization?.organization_id || undefined,
          organization_role: "staff",
          // Donor-specific fields
          create_donor: true,
          blood_type: data.blood_type,
          date_of_birth: data.date_of_birth,
          gender: data.gender,
          city: sanitizeString(data.city),
          address: data.address ? sanitizeString(data.address) : undefined,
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
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error adding donor:", error);
      toast.error("Erro ao cadastrar doador: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-lg md:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {showForm ? "Adicionar Novo Doador" : "Registar Doador"}
          </DialogTitle>
        </DialogHeader>

        {!showForm ? (
          <div className="space-y-4">
            {/* Search Section */}
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Buscar doador existente
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Digite email ou telefone do doador..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pl-10"
                />
                {searching && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Verifique se o doador já está cadastrado no sistema antes de criar um novo registo
              </p>
            </div>

            {/* Found Donor Card */}
            {foundDonor && (
              <ExistingDonorCard
                donor={foundDonor}
                onRegisterVisit={handleRegisterVisit}
                onCreateNew={handleCreateNew}
                loading={loading}
              />
            )}

            {/* No donor found or not searched yet */}
            {!foundDonor && searchInput.length >= 3 && !searching && (
              <div className="text-center py-6 space-y-3 border rounded-lg bg-muted/30">
                <p className="text-muted-foreground">
                  Nenhum doador encontrado com "{searchInput}"
                </p>
                <Button onClick={handleCreateNew}>
                  Criar Novo Doador
                </Button>
              </div>
            )}

            {/* Initial state */}
            {searchInput.length < 3 && (
              <div className="text-center py-6 space-y-3 border rounded-lg bg-muted/30">
                <p className="text-muted-foreground">
                  Digite pelo menos 3 caracteres para buscar
                </p>
                <Button variant="outline" onClick={handleCreateNew}>
                  Cadastrar Novo Doador Diretamente
                </Button>
              </div>
            )}
          </div>
        ) : (
          /* Registration Form */
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <FormField
                  control={form.control}
                  name="full_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome Completo</FormLabel>
                      <FormControl>
                        <Input {...field} />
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
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} />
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
                        <Input type="tel" {...field} />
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
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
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
                        <DateOfBirthPicker
                          value={parseDate(field.value) || undefined}
                          onChange={(date) => field.onChange(date ? toISODateString(date) : "")}
                          minAge={18}
                          maxAge={100}
                        />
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
                  name="address"
                  render={({ field }) => (
                    <FormItem className="col-span-1 sm:col-span-2">
                      <FormLabel>Endereço</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter className="flex-col sm:flex-row gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                  className="w-full sm:w-auto"
                >
                  ← Voltar à Busca
                </Button>
                <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Cadastrando...
                    </>
                  ) : (
                    "Cadastrar"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
