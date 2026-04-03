import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { 
  Search, CheckCircle, AlertCircle, Clock, Loader2, User, Droplet, Scale, Heart, 
  Phone, CalendarIcon, ChevronLeft, ChevronRight, ArrowUpDown, CalendarPlus 
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { EligibilityAlerts } from "./EligibilityAlerts";
import { ValidationHistoryCard } from "./ValidationHistoryCard";
import { useNavigate } from "react-router-dom";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const INELIGIBILITY_REASONS = [
  { value: "medication", label: "Medicação em curso" },
  { value: "disease", label: "Doença recente" },
  { value: "travel", label: "Viagem recente (área de risco)" },
  { value: "tattoo", label: "Tatuagem/Piercing recente" },
  { value: "surgery", label: "Cirurgia recente" },
  { value: "weight", label: "Peso insuficiente" },
  { value: "age", label: "Idade fora do limite" },
  { value: "anemia", label: "Anemia" },
  { value: "pregnancy", label: "Gravidez/Amamentação" },
  { value: "chronic", label: "Condição crónica" },
  { value: "other", label: "Outro motivo" },
];

const ITEMS_PER_PAGE = 10;

interface DonorForValidation {
  id: string;
  user_id: string;
  blood_type: string;
  blood_type_verified: boolean;
  date_of_birth: string;
  gender: string;
  city: string;
  weight_kg: number | null;
  has_chronic_conditions: boolean;
  chronic_conditions_notes: string | null;
  current_medications: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  is_eligible: boolean;
  verified_at: string | null;
  triage_notes: string | null;
  ineligibility_reason: string | null;
  reassessment_date: string | null;
  created_at: string;
  profiles: {
    full_name: string;
    email: string;
    phone: string | null;
  };
}

type SortField = "created_at" | "name" | "status";
type SortOrder = "asc" | "desc";

export function DonorValidationTab() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "verified">("pending");
  const [selectedDonor, setSelectedDonor] = useState<DonorForValidation | null>(null);
  const [validationOpen, setValidationOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  
  // Validation form state
  const [confirmedBloodType, setConfirmedBloodType] = useState<string>("");
  const [triageNotes, setTriageNotes] = useState("");
  const [isEligible, setIsEligible] = useState(true);
  const [ineligibilityReason, setIneligibilityReason] = useState<string>("");
  const [reassessmentDate, setReassessmentDate] = useState<Date | undefined>(undefined);
  
  const queryClient = useQueryClient();

  const { data: donors, isLoading } = useQuery({
    queryKey: ["donors-validation", filterStatus],
    queryFn: async (): Promise<DonorForValidation[]> => {
      let query = supabase
        .from("donors")
        .select(`
          id, user_id, blood_type, blood_type_verified, date_of_birth, gender, city,
          weight_kg, has_chronic_conditions, chronic_conditions_notes, current_medications,
          emergency_contact_name, emergency_contact_phone, is_eligible, verified_at,
          triage_notes, ineligibility_reason, reassessment_date, created_at,
          profiles:user_id (
            full_name,
            email,
            phone
          )
        `)
        .order("created_at", { ascending: false });

      if (filterStatus === "pending") {
        query = query.eq("blood_type_verified", false);
      } else if (filterStatus === "verified") {
        query = query.eq("blood_type_verified", true);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as DonorForValidation[];
    },
  });

  // Filter and sort donors
  const filteredAndSortedDonors = (() => {
    if (!donors) return [];
    
    let result = donors.filter((donor) => {
      const searchLower = searchTerm.toLowerCase();
      return (
        donor.profiles?.full_name?.toLowerCase().includes(searchLower) ||
        donor.profiles?.email?.toLowerCase().includes(searchLower) ||
        donor.blood_type?.toLowerCase().includes(searchLower) ||
        donor.city?.toLowerCase().includes(searchLower)
      );
    });

    // Sort
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "name":
          comparison = (a.profiles?.full_name || "").localeCompare(b.profiles?.full_name || "");
          break;
        case "status":
          comparison = (a.blood_type_verified ? 1 : 0) - (b.blood_type_verified ? 1 : 0);
          break;
        case "created_at":
        default:
          comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });

    return result;
  })();

  // Pagination
  const totalPages = Math.ceil(filteredAndSortedDonors.length / ITEMS_PER_PAGE);
  const paginatedDonors = filteredAndSortedDonors.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const openValidation = (donor: DonorForValidation) => {
    setSelectedDonor(donor);
    setConfirmedBloodType(donor.blood_type);
    setTriageNotes(donor.triage_notes || "");
    setIsEligible(donor.is_eligible);
    setIneligibilityReason(donor.ineligibility_reason || "");
    setReassessmentDate(donor.reassessment_date ? new Date(donor.reassessment_date) : undefined);
    setValidationOpen(true);
  };

  const handleValidate = async () => {
    if (!selectedDonor) return;
    
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const updateData: Record<string, unknown> = {
        blood_type: confirmedBloodType,
        blood_type_verified: true,
        verified_at: new Date().toISOString(),
        verified_by: user?.id,
        triage_notes: triageNotes || null,
        is_eligible: isEligible,
        ineligibility_reason: !isEligible ? ineligibilityReason : null,
        reassessment_date: !isEligible && reassessmentDate 
          ? format(reassessmentDate, "yyyy-MM-dd") 
          : null,
      };

      const { error } = await supabase
        .from("donors")
        .update(updateData)
        .eq("id", selectedDonor.id);

      if (error) throw error;

      // Insert validation history
      await supabase.from("donor_validations").insert({
        donor_id: selectedDonor.id,
        validated_by: user?.id,
        blood_type_result: confirmedBloodType,
        is_eligible: isEligible,
        ineligibility_reason: !isEligible ? ineligibilityReason : null,
        reassessment_date: !isEligible && reassessmentDate 
          ? format(reassessmentDate, "yyyy-MM-dd") 
          : null,
        triage_notes: triageNotes || null,
      });

      // Send validation email
      try {
        await supabase.functions.invoke("send-validation-email", {
          body: {
            donor_email: selectedDonor.profiles?.email,
            donor_name: selectedDonor.profiles?.full_name || "Doador",
            blood_type: confirmedBloodType,
            is_eligible: isEligible,
            ineligibility_reason: !isEligible ? ineligibilityReason : null,
            reassessment_date: !isEligible && reassessmentDate 
              ? format(reassessmentDate, "dd/MM/yyyy") 
              : null,
          },
        });
        
      } catch (emailError) {
        console.error("Error sending validation email:", emailError);
      }

      toast.success("Doador validado com sucesso!");
      setValidationOpen(false);
      queryClient.invalidateQueries({ queryKey: ["donors-validation"] });
      queryClient.invalidateQueries({ queryKey: ["donors"] });
      queryClient.invalidateQueries({ queryKey: ["donor-validations"] });
    } catch (error: unknown) {
      console.error("Error validating donor:", error);
      const errorMessage = error instanceof Error ? error.message : "Erro desconhecido";
      toast.error("Erro ao validar doador: " + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleDonation = () => {
    if (selectedDonor) {
      setValidationOpen(false);
      navigate(`/scheduling?donor=${selectedDonor.id}`);
    }
  };

  const getAge = (dateOfBirth: string) => {
    const birth = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
    setCurrentPage(1);
  };

  const pendingCount = donors?.filter(d => !d.blood_type_verified).length || 0;
  const verifiedCount = donors?.filter(d => d.blood_type_verified).length || 0;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pendentes de Validação
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-yellow-500" />
              <span className="text-2xl font-bold">{pendingCount}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Validados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="text-2xl font-bold">{verifiedCount}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total de Doadores
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{donors?.length || 0}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, email, cidade..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-10"
          />
        </div>
        <Select value={filterStatus} onValueChange={(v) => {
          setFilterStatus(v as "all" | "pending" | "verified");
          setCurrentPage(1);
        }}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="pending">Pendentes</SelectItem>
            <SelectItem value="verified">Validados</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Results count and pagination info */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {filteredAndSortedDonors.length} doador(es) encontrado(s)
          {totalPages > 1 && ` • Página ${currentPage} de ${totalPages}`}
        </span>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 -ml-3"
                  onClick={() => toggleSort("name")}
                >
                  Doador
                  <ArrowUpDown className="ml-1 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>Tipo Sanguíneo</TableHead>
              <TableHead>Cidade</TableHead>
              <TableHead>Idade</TableHead>
              <TableHead>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 -ml-3"
                  onClick={() => toggleSort("status")}
                >
                  Status
                  <ArrowUpDown className="ml-1 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 -ml-3"
                  onClick={() => toggleSort("created_at")}
                >
                  Cadastro
                  <ArrowUpDown className="ml-1 h-3 w-3" />
                </Button>
              </TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                </TableRow>
              ))
            ) : paginatedDonors.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  Nenhum doador encontrado
                </TableCell>
              </TableRow>
            ) : (
              paginatedDonors.map((donor) => (
                <TableRow key={donor.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{donor.profiles?.full_name}</p>
                      <p className="text-sm text-muted-foreground">{donor.profiles?.email}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono">
                      {donor.blood_type}
                    </Badge>
                  </TableCell>
                  <TableCell>{donor.city}</TableCell>
                  <TableCell>{getAge(donor.date_of_birth)} anos</TableCell>
                  <TableCell>
                    {donor.blood_type_verified ? (
                      <Badge variant="secondary" className="bg-green-500/10 text-green-600">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Validado
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600">
                        <Clock className="h-3 w-3 mr-1" />
                        Pendente
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {format(new Date(donor.created_at), "dd/MM/yyyy", { locale: ptBR })}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" onClick={() => openValidation(donor)}>
                      {donor.blood_type_verified ? "Ver" : "Validar"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </Button>
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum: number;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }
              return (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(pageNum)}
                  className="w-8 h-8 p-0"
                >
                  {pageNum}
                </Button>
              );
            })}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
          >
            Próximo
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Validation Dialog */}
      <Dialog open={validationOpen} onOpenChange={setValidationOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Validação de Doador</DialogTitle>
            <DialogDescription>
              Revise os dados do doador e confirme as informações após triagem presencial.
            </DialogDescription>
          </DialogHeader>

          {selectedDonor && (
            <div className="space-y-6">
              {/* Eligibility Alerts */}
              <EligibilityAlerts
                weightKg={selectedDonor.weight_kg}
                dateOfBirth={selectedDonor.date_of_birth}
                hasChronicConditions={selectedDonor.has_chronic_conditions}
                chronicConditionsNotes={selectedDonor.chronic_conditions_notes}
              />

              {/* Donor Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <User className="h-5 w-5" />
                    {selectedDonor.profiles?.full_name}
                  </CardTitle>
                  <CardDescription>{selectedDonor.profiles?.email}</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Telefone:</span>{" "}
                    {selectedDonor.profiles?.phone || "Não informado"}
                  </div>
                  <div>
                    <span className="text-muted-foreground">Idade:</span>{" "}
                    {getAge(selectedDonor.date_of_birth)} anos
                  </div>
                  <div>
                    <span className="text-muted-foreground">Gênero:</span>{" "}
                    {selectedDonor.gender === "male" ? "Masculino" : "Feminino"}
                  </div>
                  <div>
                    <span className="text-muted-foreground">Cidade:</span>{" "}
                    {selectedDonor.city}
                  </div>
                </CardContent>
              </Card>

              {/* Health Info */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Heart className="h-5 w-5" />
                    Informações de Saúde (Auto-declaradas)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <Droplet className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Tipo Sanguíneo:</span>{" "}
                      <Badge variant="outline">{selectedDonor.blood_type}</Badge>
                      {!selectedDonor.blood_type_verified && (
                        <Badge variant="secondary" className="text-xs">Não verificado</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Scale className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Peso:</span>{" "}
                      {selectedDonor.weight_kg ? `${selectedDonor.weight_kg} kg` : "Não informado"}
                    </div>
                  </div>

                  {selectedDonor.has_chronic_conditions && (
                    <div className="p-3 rounded-md bg-yellow-500/10 border border-yellow-500/20">
                      <div className="flex items-center gap-2 text-yellow-600 font-medium mb-1">
                        <AlertCircle className="h-4 w-4" />
                        Condições Crônicas Declaradas
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {selectedDonor.chronic_conditions_notes || "Não especificado"}
                      </p>
                    </div>
                  )}

                  {selectedDonor.current_medications && (
                    <div>
                      <span className="text-sm text-muted-foreground">Medicações em uso:</span>
                      <p className="text-sm mt-1">{selectedDonor.current_medications}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Emergency Contact */}
              {(selectedDonor.emergency_contact_name || selectedDonor.emergency_contact_phone) && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Phone className="h-5 w-5" />
                      Contato de Emergência
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm">
                    <p>{selectedDonor.emergency_contact_name || "Não informado"}</p>
                    <p className="text-muted-foreground">
                      {selectedDonor.emergency_contact_phone || "Não informado"}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Validation History */}
              <ValidationHistoryCard donorId={selectedDonor.id} />

              {/* Validation Form */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Validação Hospitalar</CardTitle>
                  <CardDescription>
                    Confirme ou corrija os dados após a triagem presencial
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Tipo Sanguíneo Confirmado</label>
                      <Select value={confirmedBloodType} onValueChange={setConfirmedBloodType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {BLOOD_TYPES.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Elegibilidade</label>
                      <Select 
                        value={isEligible ? "eligible" : "not_eligible"} 
                        onValueChange={(v) => setIsEligible(v === "eligible")}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="eligible">Apto para doar</SelectItem>
                          <SelectItem value="not_eligible">Inapto temporariamente</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Ineligibility fields - conditionally shown */}
                  {!isEligible && (
                    <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg border">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Motivo de Inaptidão</label>
                        <Select value={ineligibilityReason} onValueChange={setIneligibilityReason}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o motivo" />
                          </SelectTrigger>
                          <SelectContent>
                            {INELIGIBILITY_REASONS.map((reason) => (
                              <SelectItem key={reason.value} value={reason.value}>
                                {reason.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Data de Reavaliação</label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !reassessmentDate && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {reassessmentDate 
                                ? format(reassessmentDate, "dd/MM/yyyy", { locale: ptBR })
                                : "Selecionar data"
                              }
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={reassessmentDate}
                              onSelect={setReassessmentDate}
                              disabled={(date) => date < new Date()}
                              initialFocus
                              className={cn("p-3 pointer-events-auto")}
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Notas de Triagem</label>
                    <Textarea
                      placeholder="Observações da triagem presencial..."
                      value={triageNotes}
                      onChange={(e) => setTriageNotes(e.target.value)}
                      className="resize-none"
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2">
            {selectedDonor?.blood_type_verified && selectedDonor?.is_eligible && (
              <Button 
                variant="outline" 
                onClick={handleScheduleDonation}
                className="w-full sm:w-auto"
              >
                <CalendarPlus className="h-4 w-4 mr-2" />
                Agendar Doação
              </Button>
            )}
            <div className="flex gap-2 w-full sm:w-auto">
              <Button variant="outline" onClick={() => setValidationOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleValidate} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Confirmar Validação
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
