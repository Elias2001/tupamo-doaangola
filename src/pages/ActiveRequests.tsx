import { useState, useEffect, useMemo } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Heart, MapPin, Clock, Droplets, AlertTriangle, Filter, X, Search, Navigation } from "lucide-react";
import { Input } from "@/components/ui/input";
import { VolunteerDialog } from "@/components/volunteers/VolunteerDialog";
import { VolunteerButton } from "@/components/volunteers/VolunteerButton";
import { useRoles } from "@/hooks/useRoles";
import { useDonorLocation } from "@/hooks/useDonorLocation";
import { calculateDistanceKm, formatDistance } from "@/lib/distance";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const URGENCY_LEVELS = [
  { value: "critical", label: "Crítica" },
  { value: "high", label: "Alta" },
  { value: "medium", label: "Média" },
  { value: "low", label: "Baixa" },
];

interface ActiveRequest {
  id: string;
  hospital_name: string;
  blood_type: string | null;
  quantity_needed: number;
  urgency: string;
  status: string;
  reason?: string;
  required_by?: string;
  created_at: string;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export default function ActiveRequests() {
  const { isDonor } = useRoles();
  const { location: donorLocation, hasLocation: hasDonorLocation } = useDonorLocation();
  const [requests, setRequests] = useState<ActiveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [volunteerDialogOpen, setVolunteerDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ActiveRequest | null>(null);
  
  // Filter states
  const [hospitalSearch, setHospitalSearch] = useState<string>("");
  const [bloodTypeFilter, setBloodTypeFilter] = useState<string>("all");
  const [urgencyFilter, setUrgencyFilter] = useState<string>("all");
  const [cityFilter, setCityFilter] = useState<string>("all");

  // Get unique cities from requests
  const availableCities = useMemo(() => {
    const cities = requests
      .map(r => r.city)
      .filter((city): city is string => Boolean(city));
    return Array.from(new Set(cities)).sort();
  }, [requests]);

  // Check if any filter is active
  const hasActiveFilters = hospitalSearch.trim() !== "" || bloodTypeFilter !== "all" || urgencyFilter !== "all" || cityFilter !== "all";

  // Clear all filters
  const clearFilters = () => {
    setHospitalSearch("");
    setBloodTypeFilter("all");
    setUrgencyFilter("all");
    setCityFilter("all");
  };

  useEffect(() => {
    fetchActiveRequests();

    const channel = supabase
      .channel("active-requests-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "hospital_requests" },
        () => fetchActiveRequests()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchActiveRequests = async () => {
    try {
      const { data, error } = await supabase
        .from("hospital_requests")
        .select("id, hospital_name, blood_type, quantity_needed, urgency, status, reason, required_by, created_at, city, latitude, longitude")
        .in("status", ["pending", "approved", "in_progress"])
        .order("urgency", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error("Error fetching active requests:", error);
      toast.error("Erro ao carregar pedidos ativos");
    } finally {
      setLoading(false);
    }
  };

  const getUrgencyBadge = (urgency: string) => {
    const config: Record<string, { variant: any; label: string; className?: string }> = {
      low: { variant: "outline", label: "Baixa" },
      medium: { variant: "secondary", label: "Média" },
      high: { variant: "destructive", label: "Alta" },
      critical: { variant: "destructive", label: "Crítica", className: "animate-pulse" },
    };
    const { variant, label, className } = config[urgency] || { variant: "default", label: urgency };
    return <Badge variant={variant} className={className}>{label}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: any; label: string }> = {
      pending: { variant: "secondary", label: "Aguardando" },
      approved: { variant: "default", label: "Aprovado" },
      in_progress: { variant: "outline", label: "Em Andamento" },
    };
    const { variant, label } = config[status] || { variant: "default", label: status };
    return <Badge variant={variant}>{label}</Badge>;
  };

  const getUrgencyOrder = (urgency: string) => {
    const order: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    return order[urgency] ?? 4;
  };

  // Calculate distance to a request
  const getDistanceToRequest = (request: ActiveRequest): number | null => {
    if (
      !hasDonorLocation ||
      !donorLocation?.latitude ||
      !donorLocation?.longitude ||
      !request.latitude ||
      !request.longitude
    ) {
      return null;
    }
    return calculateDistanceKm(
      donorLocation.latitude,
      donorLocation.longitude,
      request.latitude,
      request.longitude
    );
  };

  // Apply filters and sort
  const filteredAndSortedRequests = useMemo(() => {
    return requests
      .filter(request => {
        if (hospitalSearch.trim() && !request.hospital_name.toLowerCase().includes(hospitalSearch.toLowerCase())) return false;
        if (bloodTypeFilter !== "all" && request.blood_type !== bloodTypeFilter) return false;
        if (urgencyFilter !== "all" && request.urgency !== urgencyFilter) return false;
        if (cityFilter !== "all" && request.city !== cityFilter) return false;
        return true;
      })
      .sort((a, b) => getUrgencyOrder(a.urgency) - getUrgencyOrder(b.urgency));
  }, [requests, hospitalSearch, bloodTypeFilter, urgencyFilter, cityFilter]);

  const criticalCount = requests.filter(r => r.urgency === "critical" || r.urgency === "high").length;

  const handleVolunteerClick = (request: ActiveRequest) => {
    setSelectedRequest(request);
    setVolunteerDialogOpen(true);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando pedidos...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Pedidos Ativos</h1>
          <p className="text-muted-foreground">
            Acompanhe os pedidos de sangue que precisam de doadores
          </p>
        </div>

        {/* Alert for urgent requests */}
        {criticalCount > 0 && (
          <Card className="border-destructive bg-destructive/5">
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <p className="font-medium text-destructive">
                  {criticalCount} pedido(s) urgente(s) precisam de doadores!
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-medium flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Filtros
              </CardTitle>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 px-2">
                  <X className="h-4 w-4 mr-1" />
                  Limpar
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Hospital Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nome do hospital..."
                  value={hospitalSearch}
                  onChange={(e) => setHospitalSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              
              <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Tipo Sanguíneo</label>
                <Select value={bloodTypeFilter} onValueChange={setBloodTypeFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos os tipos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os tipos</SelectItem>
                    {BLOOD_TYPES.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Urgência</label>
                <Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todas as urgências" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as urgências</SelectItem>
                    {URGENCY_LEVELS.map(level => (
                      <SelectItem key={level.value} value={level.value}>{level.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Cidade</label>
                <Select value={cityFilter} onValueChange={setCityFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todas as cidades" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as cidades</SelectItem>
                    {availableCities.map(city => (
                      <SelectItem key={city} value={city}>{city}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              </div>
            </div>
            
            {hasActiveFilters && (
              <p className="text-sm text-muted-foreground mt-3">
                Mostrando {filteredAndSortedRequests.length} de {requests.length} pedidos
              </p>
            )}
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Pedidos</CardTitle>
              <Heart className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{requests.length}</div>
              <p className="text-xs text-muted-foreground">Pedidos aguardando doações</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Urgentes</CardTitle>
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{criticalCount}</div>
              <p className="text-xs text-muted-foreground">Precisam de atenção imediata</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tipos Necessários</CardTitle>
              <Droplets className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1">
                {Array.from(new Set(requests.map(r => r.blood_type).filter(Boolean))).map((type) => (
                  <Badge key={type} variant="outline" className="text-xs">
                    {type}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Requests List */}
        {filteredAndSortedRequests.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center space-y-4">
                <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                  <Heart className="h-8 w-8 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">
                    {hasActiveFilters ? "Nenhum pedido encontrado" : "Nenhum pedido ativo"}
                  </h3>
                  <p className="text-muted-foreground text-sm mt-1">
                    {hasActiveFilters 
                      ? "Tente ajustar os filtros para ver mais pedidos."
                      : "Não há pedidos de sangue ativos no momento."
                    }
                  </p>
                  {hasActiveFilters && (
                    <Button variant="outline" size="sm" onClick={clearFilters} className="mt-3">
                      Limpar filtros
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredAndSortedRequests.map((request) => (
              <Card 
                key={request.id} 
                className={
                  request.urgency === "critical" || request.urgency === "high"
                    ? "border-l-4 border-l-destructive"
                    : ""
                }
              >
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {getUrgencyBadge(request.urgency)}
                          {getStatusBadge(request.status)}
                          {(() => {
                            const distance = getDistanceToRequest(request);
                            if (distance !== null) {
                              return (
                                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800">
                                  <Navigation className="h-3 w-3 mr-1" />
                                  {formatDistance(distance)}
                                </Badge>
                              );
                            }
                            return null;
                          })()}
                        </div>
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          {request.hospital_name}
                        </h3>
                        {request.city && (
                          <p className="text-sm text-muted-foreground">{request.city}</p>
                        )}
                      </div>
                      {request.blood_type && (
                        <div className="text-center">
                          <div className="text-2xl font-bold text-primary">{request.blood_type}</div>
                          <div className="text-xs text-muted-foreground">Tipo</div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Quantidade:</span>
                        <span className="ml-2 font-medium">{request.quantity_needed}ml</span>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {new Date(request.created_at).toLocaleDateString("pt-BR")}
                      </div>
                    </div>

                    {request.reason && (
                      <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded">
                        {request.reason}
                      </p>
                    )}

                    {request.required_by && (
                      <p className="text-sm text-muted-foreground">
                        <strong>Necessário até:</strong>{" "}
                        {new Date(request.required_by).toLocaleString("pt-BR")}
                      </p>
                    )}

                    {/* Volunteer Button - only for donors */}
                    {isDonor && (
                      <div className="pt-2 border-t">
                        <VolunteerButton
                          requestId={request.id}
                          onClick={() => handleVolunteerClick(request)}
                        />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Volunteer Dialog */}
      <VolunteerDialog
        open={volunteerDialogOpen}
        onOpenChange={setVolunteerDialogOpen}
        request={selectedRequest}
        onVolunteered={fetchActiveRequests}
      />
    </DashboardLayout>
  );
}
