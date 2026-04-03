import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar, MapPin, Plus, Heart, Trophy, Award, Star, Search, Droplet, CheckCircle, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { DateTimePicker } from "@/components/ui/datetime-picker";
import { toISODateTimeString, parseDate, formatDateTime } from "@/lib/dateUtils";

export default function MyDonations() {
  const { profile } = useAuth();
  const [donations, setDonations] = useState<any[]>([]);
  const [donorData, setDonorData] = useState<any>(null);
  const [badges, setBadges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("overview");
  const [formData, setFormData] = useState({
    scheduled_date: undefined as Date | undefined,
    location: "",
    notes: "",
  });

  useEffect(() => {
    fetchDonorAndDonations();
  }, [profile]);

  const fetchDonorAndDonations = async () => {
    try {
      // Get donor data
      const { data: donor, error: donorError } = await supabase
        .from("donors")
        .select("*")
        .eq("user_id", profile?.id)
        .single();

      if (donorError) throw donorError;
      setDonorData(donor);

      // Get badges
      const { data: badgesData, error: badgesError } = await supabase
        .from("badges")
        .select("*")
        .eq("donor_id", donor.id)
        .order("earned_at", { ascending: false });

      if (badgesError) throw badgesError;
      setBadges(badgesData || []);

      // Get donations
      const { data: donationsData, error: donationsError } = await supabase
        .from("donations")
        .select(`
          *,
          hospital_requests (
            hospital_name,
            blood_type
          )
        `)
        .eq("donor_id", donor.id)
        .order("scheduled_date", { ascending: false });

      if (donationsError) throw donationsError;
      setDonations(donationsData || []);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!donorData?.is_eligible) {
      toast.error("Você ainda não está elegível para doar. Aguarde o período necessário.");
      return;
    }

    try {
      const { error } = await supabase.from("donations").insert({
        donor_id: donorData.id,
        scheduled_date: formData.scheduled_date ? formData.scheduled_date.toISOString() : new Date().toISOString(),
        location: formData.location,
        notes: formData.notes,
        status: "scheduled",
      });

      if (error) throw error;

      toast.success("Doação agendada com sucesso!");
      setDialogOpen(false);
      setFormData({
        scheduled_date: undefined,
        location: "",
        notes: "",
      });
      fetchDonorAndDonations();
    } catch (error: any) {
      console.error("Error scheduling donation:", error);
      toast.error(error.message || "Erro ao agendar doação");
    }
  };

  const filteredDonations = donations.filter(donation => {
    const matchesSearch = 
      donation.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      donation.notes?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || donation.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case "completed": return "default";
      case "scheduled": return "secondary";
      case "cancelled": return "destructive";
      default: return "outline";
    }
  };

  const getStatusLabel = (status: string): string => {
    switch (status) {
      case "completed": return "Completa";
      case "scheduled": return "Agendada";
      case "cancelled": return "Cancelada";
      case "no_show": return "Faltou";
      default: return status;
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!donorData) {
    return (
      <DashboardLayout>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <Heart className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Complete Seu Perfil</h3>
              <p className="text-muted-foreground mb-4">
                Para começar a doar, você precisa completar suas informações de doador.
              </p>
              <Button onClick={() => window.location.href = "/profile"}>
                Ir para Perfil
              </Button>
            </div>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  const getNextBadge = () => {
    const totalDonations = donorData.total_donations;
    if (totalDonations === 0) return { label: "Primeira Doação", needed: 1 };
    if (totalDonations < 5) return { label: "5 Doações", needed: 5 - totalDonations };
    if (totalDonations < 10) return { label: "10 Doações", needed: 10 - totalDonations };
    if (totalDonations < 25) return { label: "25 Doações", needed: 25 - totalDonations };
    if (totalDonations < 50) return { label: "50 Doações", needed: 50 - totalDonations };
    if (totalDonations < 100) return { label: "Salvador de Vidas", needed: 100 - totalDonations };
    return null;
  };

  const nextBadge = getNextBadge();

  // Prepare chart data - donations per month with cumulative count
  const getChartData = () => {
    if (donations.length === 0) return [];
    
    const completedDonations = donations
      .filter(d => d.status === "completed")
      .sort((a, b) => new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime());
    
    const monthlyData: { [key: string]: number } = {};
    
    completedDonations.forEach(donation => {
      const date = new Date(donation.scheduled_date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyData[monthKey] = (monthlyData[monthKey] || 0) + 1;
    });
    
    let cumulative = 0;
    return Object.entries(monthlyData).map(([month, count]) => {
      cumulative += count;
      const [year, monthNum] = month.split('-');
      const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      return {
        month: `${monthNames[parseInt(monthNum) - 1]}/${year.slice(2)}`,
        doações: count,
        total: cumulative
      };
    });
  };

  const chartData = getChartData();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Minhas Doações</h1>
            <p className="text-muted-foreground">Acompanhe seu histórico e agende novas doações de sangue</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button disabled={!donorData.is_eligible} className="bg-red-600 hover:bg-red-700">
                <Plus className="h-4 w-4 mr-2" />
                Agendar Doação
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Agendar Nova Doação</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="scheduled_date">
                    <Calendar className="h-4 w-4 inline mr-2" />
                    Data e Hora
                  </Label>
                  <DateTimePicker
                    value={formData.scheduled_date}
                    onChange={(date) => setFormData({ ...formData, scheduled_date: date })}
                    placeholder="Selecionar data e hora"
                    minDate={new Date()}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">
                    <MapPin className="h-4 w-4 inline mr-2" />
                    Local da Doação
                  </Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="Ex: Hospital Central de Luanda"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Observações</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                    placeholder="Informações adicionais..."
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">Agendar</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {badges.length > 0 && (
          <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-primary" />
                Suas Conquistas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold">{badges.length}</p>
                    <p className="text-sm text-muted-foreground">
                      {badges.length === 1 ? "Conquista Desbloqueada" : "Conquistas Desbloqueadas"}
                    </p>
                  </div>
                  {nextBadge && (
                    <div className="text-right">
                      <p className="text-sm font-medium">Próxima: {nextBadge.label}</p>
                      <p className="text-xs text-muted-foreground">
                        Faltam {nextBadge.needed} {nextBadge.needed === 1 ? "doação" : "doações"}
                      </p>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {badges.slice(0, 6).map((badge) => (
                    <TooltipProvider key={badge.id}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="p-2 bg-background rounded-lg border hover:border-primary transition-colors cursor-pointer">
                            <Trophy className="h-5 w-5 text-primary" />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="font-medium capitalize">{badge.achievement_type.replace(/_/g, ' ')}</p>
                          <p className="text-xs">{new Date(badge.earned_at).toLocaleDateString("pt-PT")}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {!donorData.is_eligible && (
          <Card className="border-warning">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <Calendar className="h-5 w-5 text-warning mt-0.5" />
                <div>
                  <h3 className="font-semibold text-warning">Período de Espera</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Você precisa aguardar {donorData.gender === "male" ? "90" : "120"} dias desde sua última doação.
                    {donorData.last_donation_date && (
                      <> Última doação: {new Date(donorData.last_donation_date).toLocaleDateString("pt-PT")}</>
                    )}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Gráfico de Evolução das Doações */}
        {chartData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Evolução das Doações
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      className="text-muted-foreground"
                      allowDecimals={false}
                    />
                    <RechartsTooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                      labelStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="total" 
                      name="Total Acumulado"
                      stroke="hsl(var(--primary))" 
                      fillOpacity={1} 
                      fill="url(#colorTotal)" 
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="text-sm text-muted-foreground text-center mt-4">
                Total acumulado de doações completadas ao longo do tempo
              </p>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Histórico de Doações ({donations.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data Agendada</TableHead>
                    <TableHead>Local</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Observações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {donations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        Nenhuma doação registrada ainda
                      </TableCell>
                    </TableRow>
                  ) : (
                    donations.map((donation) => (
                      <TableRow key={donation.id}>
                        <TableCell>
                          {new Date(donation.scheduled_date).toLocaleString("pt-PT")}
                        </TableCell>
                        <TableCell className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          {donation.location}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              donation.status === "completed"
                                ? "default"
                                : donation.status === "cancelled"
                                ? "destructive"
                                : "secondary"
                            }
                            className="capitalize"
                          >
                            {donation.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {donation.notes || "—"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
