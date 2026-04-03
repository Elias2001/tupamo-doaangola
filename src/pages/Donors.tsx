import { useEffect, useState, useMemo } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { ScrollableTabsList, ScrollableTabsTrigger } from "@/components/ui/scrollable-tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Droplet, MapPin, Phone, UserPlus, Download, ChevronLeft, ChevronRight, CalendarClock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useRoles } from "@/hooks/useRoles";
import { useAuth } from "@/contexts/AuthContext";
import { DonorRegistrationWizard } from "@/components/donors/DonorRegistrationWizard";
import { EditDonorDialog } from "@/components/donors/EditDonorDialog";
import { RegisterDonationForm } from "@/components/donors/RegisterDonationForm";
import { DonorNotificationsTab } from "@/components/donors/DonorNotificationsTab";
import { NotificationHistoryTab } from "@/components/donors/NotificationHistoryTab";
import { DonorValidationTab } from "@/components/donors/DonorValidationTab";
import { DonorStatsCards } from "@/components/donors/DonorStatsCards";
import { DonorFilters } from "@/components/donors/DonorFilters";
import { toast } from "sonner";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { StatsCardsSkeleton, TableSkeleton } from "@/components/ui/skeletons";

const ITEMS_PER_PAGE = 10;

export default function Donors() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [donors, setDonors] = useState<any[]>([]);
  const [donations, setDonations] = useState<any[]>([]);
  const [scheduledCount, setScheduledCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [bloodTypeFilter, setBloodTypeFilter] = useState("all");
  const [eligibilityFilter, setEligibilityFilter] = useState("all");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedDonor, setSelectedDonor] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("donors");
  const [currentPage, setCurrentPage] = useState(1);
  const { canManage, loading: rolesLoading } = useRoles();

  useEffect(() => {
    if (!rolesLoading) {
      fetchDonors();
      fetchDonations();
      fetchScheduledCount();
    }

    const donorsChannel = supabase
      .channel("donors-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "donors" },
        () => fetchDonors()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "donations" },
        () => {
          fetchDonations();
          fetchDonors();
          fetchScheduledCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(donorsChannel);
    };
  }, [rolesLoading]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, bloodTypeFilter, eligibilityFilter]);

  const fetchScheduledCount = async () => {
    try {
      const { count, error } = await supabase
        .from("donations")
        .select("*", { count: "exact", head: true })
        .eq("status", "scheduled")
        .gte("scheduled_date", new Date().toISOString());

      if (error) throw error;
      setScheduledCount(count || 0);
    } catch (error) {
      console.error("Error fetching scheduled count:", error);
    }
  };

  const fetchDonations = async () => {
    try {
      const { data, error } = await supabase
        .from("donations")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setDonations(data || []);
    } catch (error) {
      console.error("Error fetching donations:", error);
    }
  };

  const fetchDonors = async () => {
    try {
      const { data, error } = await supabase
        .from("donors")
        .select(`
          *,
          profiles:user_id (
            full_name,
            email,
            phone
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setDonors(data || []);
    } catch (error) {
      console.error("Error fetching donors:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredDonors = useMemo(() => {
    return donors.filter(donor => {
      const matchesSearch = donor.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           donor.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           donor.registration_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           donor.profiles?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           donor.blood_type?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesBloodType = bloodTypeFilter === "all" || donor.blood_type === bloodTypeFilter;
      const matchesEligibility = eligibilityFilter === "all" || 
                                 (eligibilityFilter === "eligible" && donor.is_eligible) ||
                                 (eligibilityFilter === "ineligible" && !donor.is_eligible);
      return matchesSearch && matchesBloodType && matchesEligibility;
    });
  }, [donors, searchTerm, bloodTypeFilter, eligibilityFilter]);

  const totalPages = Math.ceil(filteredDonors.length / ITEMS_PER_PAGE);
  const paginatedDonors = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredDonors.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredDonors, currentPage]);

  const getStats = () => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    return {
      total: donors.length,
      eligible: donors.filter((d) => d.is_eligible).length,
      scheduled: scheduledCount,
      thisMonth: donations.filter((d) => {
        const donationDate = new Date(d.created_at);
        return donationDate.getMonth() === currentMonth && donationDate.getFullYear() === currentYear && d.status === "completed";
      }).length,
    };
  };

  const stats = getStats();

  const exportToCSV = () => {
    const headers = ["Nº Registro", "Nome", "Email", "Telefone", "Tipo Sanguíneo", "Cidade", "Última Doação", "Total Doações", "Elegível"];
    const rows = filteredDonors.map(donor => [
      donor.registration_number || "",
      donor.profiles?.full_name || "",
      donor.profiles?.email || "",
      donor.profiles?.phone || "",
      donor.blood_type,
      donor.city,
      donor.last_donation_date ? format(new Date(donor.last_donation_date), "dd/MM/yyyy") : "Nunca",
      donor.total_donations,
      donor.is_eligible ? "Sim" : "Não"
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(","))
      .join("\n");

    const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `doadores_${format(new Date(), "yyyy-MM-dd")}.csv`;
    link.click();
    toast.success("Lista exportada com sucesso!");
  };

  if (loading || rolesLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Gestão de Doadores</h1>
            <p className="text-muted-foreground">Carregando doadores...</p>
          </div>
          <StatsCardsSkeleton />
          <TableSkeleton rows={8} />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Gestão de Doadores</h1>
            <p className="text-muted-foreground">Gerencie cadastros, agendamentos e histórico de doadores</p>
          </div>
          <div className="flex gap-2">
            {canManage && (
              <>
                <Button variant="outline" onClick={() => navigate("/scheduling")}>
                  <CalendarClock className="h-4 w-4 mr-2" />
                  Ver Agendamentos
                </Button>
                <Button variant="outline" onClick={exportToCSV}>
                  <Download className="h-4 w-4 mr-2" />
                  Exportar CSV
                </Button>
                <Button onClick={() => setAddDialogOpen(true)} className="bg-red-600 hover:bg-red-700">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Novo Doador
                </Button>
              </>
            )}
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <ScrollableTabsList>
            <ScrollableTabsTrigger value="donors">Doadores</ScrollableTabsTrigger>
            <ScrollableTabsTrigger value="register">Registrar Doação</ScrollableTabsTrigger>
            <ScrollableTabsTrigger value="notifications">Notificações</ScrollableTabsTrigger>
            <ScrollableTabsTrigger value="history">Histórico</ScrollableTabsTrigger>
            <ScrollableTabsTrigger value="validation">Validação</ScrollableTabsTrigger>
          </ScrollableTabsList>

          <TabsContent value="donors" className="space-y-6">
            {/* Filters */}
            <DonorFilters
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              bloodTypeFilter={bloodTypeFilter}
              onBloodTypeChange={setBloodTypeFilter}
              eligibilityFilter={eligibilityFilter}
              onEligibilityChange={setEligibilityFilter}
            />

            {/* Stats Cards */}
            <DonorStatsCards stats={stats} />

            {/* Donors List */}
            {donors.length === 0 ? (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center space-y-4">
                    <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                      <UserPlus className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">Nenhum doador encontrado</h3>
                      <p className="text-muted-foreground text-sm mt-1">
                        Comece cadastrando o primeiro doador no sistema.
                      </p>
                    </div>
                    {canManage && (
                      <Button onClick={() => setAddDialogOpen(true)} className="bg-red-600 hover:bg-red-700">
                        Cadastrar Primeiro Doador
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nº Registro</TableHead>
                          <TableHead>Nome</TableHead>
                          <TableHead>Tipo Sanguíneo</TableHead>
                          <TableHead>Cidade</TableHead>
                          <TableHead>Contato</TableHead>
                          <TableHead>Última Doação</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead>Status</TableHead>
                          {canManage && <TableHead>Ações</TableHead>}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {paginatedDonors.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={canManage ? 9 : 8} className="text-center text-muted-foreground py-8">
                              Nenhum doador encontrado com os filtros aplicados
                            </TableCell>
                          </TableRow>
                        ) : (
                          paginatedDonors.map((donor) => (
                            <TableRow key={donor.id}>
                              <TableCell className="font-mono text-sm">
                                {donor.registration_number}
                              </TableCell>
                              <TableCell className="font-medium">
                                {donor.profiles?.full_name || "N/A"}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="font-semibold">
                                  <Droplet className="h-3 w-3 mr-1 text-primary" />
                                  {donor.blood_type}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1 text-sm">
                                  <MapPin className="h-3 w-3 text-muted-foreground" />
                                  {donor.city}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1 text-sm">
                                  <Phone className="h-3 w-3 text-muted-foreground" />
                                  {donor.profiles?.phone || "N/A"}
                                </div>
                              </TableCell>
                              <TableCell className="text-sm">
                                {donor.last_donation_date 
                                  ? format(new Date(donor.last_donation_date), "dd/MM/yyyy", { locale: pt })
                                  : <span className="text-muted-foreground">Nunca</span>}
                              </TableCell>
                              <TableCell>{donor.total_donations}</TableCell>
                              <TableCell>
                                {donor.is_eligible ? (
                                  <Badge variant="default">Elegível</Badge>
                                ) : (
                                  <Badge variant="destructive">Inelegível</Badge>
                                )}
                              </TableCell>
                              {canManage && (
                                <TableCell>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setSelectedDonor(donor);
                                      setEditDialogOpen(true);
                                    }}
                                  >
                                    Editar
                                  </Button>
                                </TableCell>
                              )}
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t">
                      <p className="text-sm text-muted-foreground">
                        Mostrando {((currentPage - 1) * ITEMS_PER_PAGE) + 1} a {Math.min(currentPage * ITEMS_PER_PAGE, filteredDonors.length)} de {filteredDonors.length} doadores
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <span className="text-sm">
                          Página {currentPage} de {totalPages}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                          disabled={currentPage === totalPages}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="register" className="space-y-6">
            <RegisterDonationForm onSuccess={() => {
              fetchDonations();
              fetchDonors();
              fetchScheduledCount();
            }} />
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6">
            {canManage ? (
              <DonorNotificationsTab donors={donors} />
            ) : (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center text-muted-foreground">
                    <p>Apenas gestores podem enviar notificações em massa.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-6">
            {canManage ? (
              <NotificationHistoryTab />
            ) : (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center text-muted-foreground">
                    <p>Apenas gestores podem visualizar o histórico de notificações.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="validation" className="space-y-4">
            {canManage ? (
              <DonorValidationTab />
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center text-muted-foreground">
                    <p>Apenas gestores podem validar doadores.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
      
      <DonorRegistrationWizard
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onSuccess={fetchDonors}
      />
      
      <EditDonorDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        donor={selectedDonor}
        onSuccess={fetchDonors}
      />
    </DashboardLayout>
  );
}
