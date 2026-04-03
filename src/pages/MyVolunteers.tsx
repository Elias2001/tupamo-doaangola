import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Heart, MapPin, Clock, XCircle, Loader2, CheckCircle, AlertTriangle, Calendar, Building } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Link } from "react-router-dom";

interface Volunteer {
  id: string;
  status: string;
  notes: string | null;
  outcome: string | null;
  scheduled_date: string | null;
  created_at: string;
  hospital_requests: {
    id: string;
    hospital_name: string;
    blood_type: string | null;
    urgency: string;
    status: string;
    city: string | null;
    required_by: string | null;
  };
}

export default function MyVolunteers() {
  const { user } = useAuth();
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [loading, setLoading] = useState(true);
  const [donorId, setDonorId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchDonorAndVolunteers();
    }
  }, [user]);

  const fetchDonorAndVolunteers = async () => {
    try {
      // Get donor id first
      const { data: donor, error: donorError } = await supabase
        .from("donors")
        .select("id")
        .eq("user_id", user?.id)
        .single();

      if (donorError || !donor) {
        setLoading(false);
        return;
      }

      setDonorId(donor.id);

      // Then fetch volunteers
      const { data, error } = await supabase
        .from("request_volunteers")
        .select(`
          id,
          status,
          notes,
          outcome,
          scheduled_date,
          created_at,
          hospital_requests (
            id,
            hospital_name,
            blood_type,
            urgency,
            status,
            city,
            required_by
          )
        `)
        .eq("donor_id", donor.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setVolunteers((data as any) || []);
    } catch (error) {
      console.error("Error fetching volunteers:", error);
      toast.error("Erro ao carregar voluntariados");
    } finally {
      setLoading(false);
    }
  };

  // Subscribe to realtime changes
  useEffect(() => {
    if (!donorId) return;

    const channel = supabase
      .channel("my-volunteers-page")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "request_volunteers" },
        () => fetchDonorAndVolunteers()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [donorId]);

  const handleCancel = async (volunteerId: string) => {
    setCancellingId(volunteerId);
    try {
      const { error } = await supabase
        .from("request_volunteers")
        .update({ status: "cancelled" })
        .eq("id", volunteerId);

      if (error) throw error;
      toast.success("Voluntariado cancelado com sucesso");
      fetchDonorAndVolunteers();
    } catch (error) {
      console.error("Error cancelling volunteer:", error);
      toast.error("Erro ao cancelar voluntariado");
    } finally {
      setCancellingId(null);
    }
  };

  const getStatusConfig = (status: string) => {
    const config: Record<string, { variant: any; label: string; icon: any; color: string }> = {
      available: { variant: "secondary", label: "Disponível", icon: Clock, color: "text-muted-foreground" },
      contacted: { variant: "default", label: "Contactado", icon: CheckCircle, color: "text-blue-500" },
      confirmed: { variant: "default", label: "Confirmado", icon: CheckCircle, color: "text-green-500" },
      scheduled: { variant: "default", label: "Agendado", icon: Calendar, color: "text-purple-500" },
      donated: { variant: "default", label: "Doou", icon: Heart, color: "text-primary" },
      cancelled: { variant: "outline", label: "Cancelado", icon: XCircle, color: "text-muted-foreground" },
      rejected: { variant: "destructive", label: "Rejeitado", icon: XCircle, color: "text-destructive" },
    };
    return config[status] || { variant: "default", label: status, icon: Clock, color: "text-muted-foreground" };
  };

  const getUrgencyConfig = (urgency: string) => {
    const config: Record<string, { variant: any; label: string }> = {
      critical: { variant: "destructive", label: "Crítico" },
      high: { variant: "warning", label: "Alta" },
      medium: { variant: "default", label: "Média" },
      low: { variant: "secondary", label: "Baixa" },
    };
    return config[urgency] || { variant: "secondary", label: urgency };
  };

  // Filter volunteers by status
  const activeVolunteers = volunteers.filter(v => 
    ["available", "contacted", "confirmed", "scheduled"].includes(v.status)
  );
  const completedVolunteers = volunteers.filter(v => v.status === "donated");
  const cancelledVolunteers = volunteers.filter(v => 
    ["cancelled", "rejected"].includes(v.status)
  );

  const stats = {
    total: volunteers.length,
    active: activeVolunteers.length,
    completed: completedVolunteers.length,
    cancelled: cancelledVolunteers.length,
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Carregando seus voluntariados...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const VolunteerCard = ({ volunteer }: { volunteer: Volunteer }) => {
    const statusConfig = getStatusConfig(volunteer.status);
    const urgencyConfig = getUrgencyConfig(volunteer.hospital_requests.urgency);
    const StatusIcon = statusConfig.icon;

    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex-1 space-y-3">
              {/* Header with status and urgency */}
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={statusConfig.variant} className="flex items-center gap-1">
                  <StatusIcon className="h-3 w-3" />
                  {statusConfig.label}
                </Badge>
                <Badge variant={urgencyConfig.variant as any}>
                  {urgencyConfig.label}
                </Badge>
              </div>

              {/* Hospital info */}
              <div className="space-y-1">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Building className="h-4 w-4 text-muted-foreground" />
                  {volunteer.hospital_requests.hospital_name}
                </h3>
                {volunteer.hospital_requests.city && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {volunteer.hospital_requests.city}
                  </p>
                )}
              </div>

              {/* Dates */}
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  Voluntariado em {format(new Date(volunteer.created_at), "dd/MM/yyyy", { locale: ptBR })}
                </span>
                {volunteer.scheduled_date && (
                  <span className="flex items-center gap-1 text-primary">
                    <Calendar className="h-4 w-4" />
                    Agendado para {format(new Date(volunteer.scheduled_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </span>
                )}
              </div>

              {/* Notes */}
              {volunteer.notes && (
                <p className="text-sm bg-muted/50 p-3 rounded-lg">
                  {volunteer.notes}
                </p>
              )}

              {/* Outcome */}
              {volunteer.outcome && (
                <div className="text-sm bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 p-3 rounded-lg">
                  <span className="font-medium text-green-700 dark:text-green-300">Resultado: </span>
                  {volunteer.outcome}
                </div>
              )}
            </div>

            {/* Blood type and actions */}
            <div className="flex flex-row sm:flex-col items-center sm:items-end gap-4">
              {volunteer.hospital_requests.blood_type && (
                <div className="text-3xl font-bold text-primary bg-primary/10 px-4 py-2 rounded-lg">
                  {volunteer.hospital_requests.blood_type}
                </div>
              )}
              
              {volunteer.status === "available" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => handleCancel(volunteer.id)}
                  disabled={cancellingId === volunteer.id}
                >
                  {cancellingId === volunteer.id ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <XCircle className="h-4 w-4 mr-1" />
                  )}
                  Cancelar
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const EmptyState = ({ message, showCTA = false }: { message: string; showCTA?: boolean }) => (
    <div className="text-center py-12">
      <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
        <Heart className="h-8 w-8 text-muted-foreground" />
      </div>
      <p className="text-muted-foreground mb-4">{message}</p>
      {showCTA && (
        <Button asChild>
          <Link to="/active-requests">
            Ver Pedidos Ativos
          </Link>
        </Button>
      )}
    </div>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Heart className="h-8 w-8 text-primary" />
            Meus Voluntariados
          </h1>
          <p className="text-muted-foreground mt-1">
            Acompanhe seus voluntariados e histórico de participações em pedidos de sangue
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">Total</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-blue-200 dark:border-blue-800">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-blue-600">{stats.active}</p>
                <p className="text-sm text-muted-foreground">Ativos</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-green-200 dark:border-green-800">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-green-600">{stats.completed}</p>
                <p className="text-sm text-muted-foreground">Concluídos</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-muted">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-muted-foreground">{stats.cancelled}</p>
                <p className="text-sm text-muted-foreground">Cancelados</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Volunteers Tabs */}
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="active" className="flex-1 sm:flex-none">
              Ativos ({stats.active})
            </TabsTrigger>
            <TabsTrigger value="completed" className="flex-1 sm:flex-none">
              Concluídos ({stats.completed})
            </TabsTrigger>
            <TabsTrigger value="history" className="flex-1 sm:flex-none">
              Histórico ({stats.cancelled})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="mt-6">
            {activeVolunteers.length === 0 ? (
              <EmptyState 
                message="Você não tem voluntariados ativos no momento." 
                showCTA 
              />
            ) : (
              <div className="space-y-4">
                {activeVolunteers.map((volunteer) => (
                  <VolunteerCard key={volunteer.id} volunteer={volunteer} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="completed" className="mt-6">
            {completedVolunteers.length === 0 ? (
              <EmptyState message="Você ainda não concluiu nenhum voluntariado." />
            ) : (
              <div className="space-y-4">
                {completedVolunteers.map((volunteer) => (
                  <VolunteerCard key={volunteer.id} volunteer={volunteer} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="history" className="mt-6">
            {cancelledVolunteers.length === 0 ? (
              <EmptyState message="Nenhum voluntariado cancelado." />
            ) : (
              <div className="space-y-4">
                {cancelledVolunteers.map((volunteer) => (
                  <VolunteerCard key={volunteer.id} volunteer={volunteer} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
