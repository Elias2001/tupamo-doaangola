import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Users, Search, Filter, AlertTriangle, Clock, MapPin, Calendar, Droplets } from "lucide-react";
import { VolunteerCard } from "@/components/volunteers/VolunteerCard";
import { ScheduleVolunteerDialog } from "@/components/volunteers/ScheduleVolunteerDialog";
import { RejectVolunteerDialog } from "@/components/volunteers/RejectVolunteerDialog";
import { RegisterOutcomeDialog } from "@/components/volunteers/RegisterOutcomeDialog";

interface Volunteer {
  id: string;
  donor_id: string;
  status: string;
  notes: string | null;
  rejection_reason: string | null;
  scheduled_date: string | null;
  hospital_notes: string | null;
  outcome: string | null;
  contacted_at: string | null;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
  donor: {
    id: string;
    user_id: string;
    blood_type: string;
    last_donation_date: string | null;
    is_eligible: boolean;
    total_donations: number;
    city: string;
    latitude: number | null;
    longitude: number | null;
    profile: {
      full_name: string;
      email: string;
      phone: string | null;
    };
  };
  distance_km?: number | null;
}

interface HospitalRequest {
  id: string;
  hospital_name: string;
  blood_type: string;
  quantity_needed: number;
  urgency: string;
  status: string;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export default function RequestVolunteers() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { canManage } = useRoles();
  const [request, setRequest] = useState<HospitalRequest | null>(null);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("date");
  
  // Dialog states
  const [scheduleDialog, setScheduleDialog] = useState<{ open: boolean; volunteer: Volunteer | null }>({ open: false, volunteer: null });
  const [rejectDialog, setRejectDialog] = useState<{ open: boolean; volunteer: Volunteer | null }>({ open: false, volunteer: null });
  const [outcomeDialog, setOutcomeDialog] = useState<{ open: boolean; volunteer: Volunteer | null }>({ open: false, volunteer: null });

  useEffect(() => {
    if (id) {
      fetchData();
      
      const channel = supabase
        .channel(`request-volunteers-${id}`)
        .on(
          "postgres_changes",
          { 
            event: "*", 
            schema: "public", 
            table: "request_volunteers",
            filter: `request_id=eq.${id}`
          },
          () => fetchData()
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [id]);

  const fetchData = async () => {
    if (!id) return;
    
    try {
      // Fetch request details
      const { data: requestData, error: requestError } = await supabase
        .from("hospital_requests")
        .select("*")
        .eq("id", id)
        .single();

      if (requestError) throw requestError;
      setRequest(requestData);

      // Fetch volunteers with donor and profile info
      const { data: volunteersData, error: volunteersError } = await supabase
        .from("request_volunteers")
        .select(`
          *,
          donor:donors(
            id,
            user_id,
            blood_type,
            last_donation_date,
            is_eligible,
            total_donations,
            city,
            latitude,
            longitude,
            profile:profiles(full_name, email, phone)
          )
        `)
        .eq("request_id", id)
        .neq("status", "cancelled")
        .order("created_at", { ascending: false });

      if (volunteersError) throw volunteersError;

      // Calculate distance for each volunteer
      const volunteersWithDistance = (volunteersData || []).map((v: any) => {
        let distance_km: number | null = null;
        if (requestData.latitude && requestData.longitude && v.donor?.latitude && v.donor?.longitude) {
          distance_km = calculateDistance(
            requestData.latitude,
            requestData.longitude,
            v.donor.latitude,
            v.donor.longitude
          );
        }
        return { ...v, distance_km };
      });

      setVolunteers(volunteersWithDistance);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "critical": return "destructive";
      case "high": return "warning";
      case "medium": return "default";
      default: return "secondary";
    }
  };

  const filteredAndSortedVolunteers = volunteers
    .filter(v => {
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        return (
          v.donor?.profile?.full_name?.toLowerCase().includes(search) ||
          v.donor?.blood_type?.toLowerCase().includes(search) ||
          v.donor?.city?.toLowerCase().includes(search)
        );
      }
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "distance":
          if (a.distance_km === null) return 1;
          if (b.distance_km === null) return -1;
          return a.distance_km - b.distance_km;
        case "eligibility":
          return (b.donor?.is_eligible ? 1 : 0) - (a.donor?.is_eligible ? 1 : 0);
        case "donations":
          return (b.donor?.total_donations || 0) - (a.donor?.total_donations || 0);
        case "date":
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });

  const stats = {
    total: volunteers.length,
    available: volunteers.filter(v => v.status === "available").length,
    contacted: volunteers.filter(v => v.status === "contacted").length,
    confirmed: volunteers.filter(v => v.status === "confirmed").length,
    completed: volunteers.filter(v => v.status === "completed").length,
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-32 w-full" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-64 w-full" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!request) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Pedido não encontrado</p>
          <Button variant="outline" onClick={() => navigate("/requests")} className="mt-4">
            Voltar aos Pedidos
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <Button variant="ghost" size="sm" onClick={() => navigate("/requests")} className="mb-2">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar aos Pedidos
            </Button>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Users className="h-8 w-8 text-primary" />
              Gestão de Voluntários
            </h1>
            <p className="text-muted-foreground">
              Gerencie os doadores que se voluntariaram para este pedido
            </p>
          </div>
        </div>

        {/* Request Summary Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{request.hospital_name}</CardTitle>
                <CardDescription className="flex items-center gap-4 mt-2">
                  {request.city && (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {request.city}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {new Date(request.created_at).toLocaleDateString("pt-PT")}
                  </span>
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-semibold text-lg px-3 py-1">
                  <Droplets className="h-4 w-4 mr-1 text-destructive" />
                  {request.blood_type}
                </Badge>
                <Badge variant={getUrgencyColor(request.urgency) as any}>
                  <AlertTriangle className="h-4 w-4 mr-1" />
                  {request.urgency}
                </Badge>
                <Badge variant="outline" className="capitalize">
                  {request.status}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-5">
              <div className="text-center p-3 rounded-lg bg-muted">
                <div className="text-2xl font-bold">{stats.total}</div>
                <div className="text-sm text-muted-foreground">Total</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-blue-500/10">
                <div className="text-2xl font-bold text-blue-600">{stats.available}</div>
                <div className="text-sm text-muted-foreground">Disponíveis</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-yellow-500/10">
                <div className="text-2xl font-bold text-yellow-600">{stats.contacted}</div>
                <div className="text-sm text-muted-foreground">Contactados</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-green-500/10">
                <div className="text-2xl font-bold text-green-600">{stats.confirmed}</div>
                <div className="text-sm text-muted-foreground">Confirmados</div>
              </div>
              <div className="text-center p-3 rounded-lg bg-primary/10">
                <div className="text-2xl font-bold text-primary">{stats.completed}</div>
                <div className="text-sm text-muted-foreground">Concluídos</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, tipo sanguíneo ou cidade..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                <SelectItem value="all">Todos os Status</SelectItem>
                <SelectItem value="available">Disponíveis</SelectItem>
                <SelectItem value="contacted">Contactados</SelectItem>
                <SelectItem value="on_hold">Em Espera</SelectItem>
                <SelectItem value="confirmed">Confirmados</SelectItem>
                <SelectItem value="rejected">Recusados</SelectItem>
                <SelectItem value="completed">Concluídos</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                <SelectItem value="date">Data de Registro</SelectItem>
                <SelectItem value="distance">Proximidade</SelectItem>
                <SelectItem value="eligibility">Elegibilidade</SelectItem>
                <SelectItem value="donations">Nº de Doações</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Volunteers List */}
        {volunteers.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold text-lg">Nenhum voluntário ainda</h3>
              <p className="text-muted-foreground mt-1">
                Os doadores que se voluntariarem aparecerão aqui
              </p>
            </CardContent>
          </Card>
        ) : filteredAndSortedVolunteers.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold text-lg">Nenhum resultado</h3>
              <p className="text-muted-foreground mt-1">
                Tente ajustar os filtros de busca
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredAndSortedVolunteers.map((volunteer) => (
              <VolunteerCard
                key={volunteer.id}
                volunteer={volunteer}
                requestBloodType={request.blood_type}
                canManage={canManage}
                onSchedule={() => setScheduleDialog({ open: true, volunteer })}
                onReject={() => setRejectDialog({ open: true, volunteer })}
                onHold={async () => {
                  await supabase
                    .from("request_volunteers")
                    .update({ status: "on_hold" })
                    .eq("id", volunteer.id);
                  fetchData();
                }}
                onContact={async () => {
                  await supabase
                    .from("request_volunteers")
                    .update({ status: "contacted" })
                    .eq("id", volunteer.id);
                  fetchData();
                }}
                onRegisterOutcome={() => setOutcomeDialog({ open: true, volunteer })}
              />
            ))}
          </div>
        )}

        {/* Dialogs */}
        <ScheduleVolunteerDialog
          open={scheduleDialog.open}
          onOpenChange={(open) => setScheduleDialog({ open, volunteer: open ? scheduleDialog.volunteer : null })}
          volunteer={scheduleDialog.volunteer}
          onSuccess={fetchData}
        />

        <RejectVolunteerDialog
          open={rejectDialog.open}
          onOpenChange={(open) => setRejectDialog({ open, volunteer: open ? rejectDialog.volunteer : null })}
          volunteer={rejectDialog.volunteer}
          onSuccess={fetchData}
        />

        <RegisterOutcomeDialog
          open={outcomeDialog.open}
          onOpenChange={(open) => setOutcomeDialog({ open, volunteer: open ? outcomeDialog.volunteer : null })}
          volunteer={outcomeDialog.volunteer}
          onSuccess={fetchData}
        />
      </div>
    </DashboardLayout>
  );
}