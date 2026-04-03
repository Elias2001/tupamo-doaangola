import { useState } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Search, Clock, CheckCircle, XCircle, AlertTriangle, Info, History } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useRateLimiter } from "@/hooks/useSecureForm";
import { RequestProgressCard } from "@/components/tracking/RequestProgressCard";
import { RequestTimeline } from "@/components/tracking/RequestTimeline";

interface RequestStatus {
  id: string;
  tracking_code: string;
  hospital_name: string;
  blood_type: string | null;
  patient_name: string | null;
  urgency: string;
  status: string;
  created_at: string;
  validation_notes: string | null;
  quantity_needed: number;
}

interface VolunteerStats {
  confirmedCount: number;
  donatedCount: number;
}

interface TimelineEvent {
  type: "created" | "approved" | "volunteer" | "donated" | "completed";
  date: string;
  description: string;
}

export default function TrackRequest() {
  const [trackingCode, setTrackingCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [request, setRequest] = useState<RequestStatus | null>(null);
  const [volunteerStats, setVolunteerStats] = useState<VolunteerStats | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [notFound, setNotFound] = useState(false);

  // Rate limiting: max 10 searches per minute
  const { checkRateLimit } = useRateLimiter(10, 60 * 1000);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!trackingCode.trim()) {
      toast.error("Digite o código de acompanhamento");
      return;
    }

    // Check rate limit
    const rateLimitResult = checkRateLimit("track-search");
    if (!rateLimitResult.allowed) {
      toast.error(`Muitas buscas. Aguarde ${rateLimitResult.waitTime} segundos.`);
      return;
    }

    setLoading(true);
    setNotFound(false);
    setRequest(null);
    setVolunteerStats(null);
    setTimeline([]);

    const { data, error } = await supabase
      .from("hospital_requests")
      .select("id, tracking_code, hospital_name, blood_type, patient_name, urgency, status, created_at, validation_notes, quantity_needed")
      .eq("tracking_code", trackingCode.trim().toUpperCase())
      .maybeSingle();

    setLoading(false);

    if (error) {
      console.error("Error fetching request:", error);
      toast.error("Erro ao buscar pedido");
      return;
    }

    if (!data) {
      setNotFound(true);
      return;
    }

    setRequest(data);

    // Fetch volunteer stats (anonymized)
    const { data: volunteers } = await supabase
      .from("request_volunteers")
      .select("status, outcome, created_at")
      .eq("request_id", data.id);

    if (volunteers) {
      const confirmedCount = volunteers.filter(v => 
        v.status === "confirmed" || v.status === "donated"
      ).length;
      const donatedCount = volunteers.filter(v => v.outcome === "donated").length;
      
      setVolunteerStats({ confirmedCount, donatedCount });

      // Build timeline
      const events: TimelineEvent[] = [
        {
          type: "created",
          date: data.created_at,
          description: "Pedido submetido",
        },
      ];

      if (data.status !== "pending" && data.status !== "cancelled") {
        events.push({
          type: "approved",
          date: data.created_at, // We don't have approval date, using created_at
          description: "Pedido aprovado pelo hospital",
        });
      }

      // Add volunteer events (anonymized)
      const confirmedVolunteers = volunteers.filter(v => 
        v.status === "confirmed" || v.status === "donated"
      );
      
      confirmedVolunteers.forEach((v, i) => {
        events.push({
          type: "volunteer",
          date: v.created_at,
          description: `Doador #${i + 1} confirmou disponibilidade`,
        });
      });

      // Add donation events (anonymized)
      const donatedVolunteers = volunteers.filter(v => v.outcome === "donated");
      donatedVolunteers.forEach((v, i) => {
        events.push({
          type: "donated",
          date: v.created_at,
          description: `Doação #${i + 1} realizada com sucesso`,
        });
      });

      if (data.status === "completed") {
        events.push({
          type: "completed",
          date: data.created_at,
          description: "Meta de doação atingida!",
        });
      }

      // Sort by date descending (most recent first)
      events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setTimeline(events);
    }
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case "pending":
        return {
          icon: Clock,
          label: "Pendente de Validação",
          color: "bg-yellow-100 text-yellow-800 border-yellow-200",
          iconColor: "text-yellow-600",
          description: "O hospital está a analisar o seu pedido. Aguarde a validação."
        };
      case "approved":
        return {
          icon: CheckCircle,
          label: "Aprovado",
          color: "bg-green-100 text-green-800 border-green-200",
          iconColor: "text-green-600",
          description: "O seu pedido foi aprovado! A necessidade de doação foi divulgada aos doadores."
        };
      case "cancelled":
        return {
          icon: XCircle,
          label: "Não Aprovado",
          color: "bg-red-100 text-red-800 border-red-200",
          iconColor: "text-red-600",
          description: "Infelizmente o pedido não foi aprovado pelo hospital."
        };
      case "completed":
        return {
          icon: CheckCircle,
          label: "Concluído",
          color: "bg-blue-100 text-blue-800 border-blue-200",
          iconColor: "text-blue-600",
          description: "O pedido foi concluído com sucesso!"
        };
      default:
        return {
          icon: Info,
          label: status,
          color: "bg-gray-100 text-gray-800 border-gray-200",
          iconColor: "text-gray-600",
          description: "Estado do pedido"
        };
    }
  };

  const getUrgencyLabel = (urgency: string) => {
    const labels: Record<string, string> = {
      low: "Baixa",
      medium: "Média",
      high: "Alta",
      critical: "Crítica"
    };
    return labels[urgency] || urgency;
  };

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground">Acompanhar Pedido</h1>
          <p className="text-muted-foreground mt-2">
            Insira o código de acompanhamento para ver o estado do seu pedido
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Buscar Pedido
            </CardTitle>
            <CardDescription>
              O código foi fornecido quando submeteu a solicitação (formato: BL-XXXXXXXX)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="flex gap-3">
              <div className="flex-1">
                <Label htmlFor="tracking_code" className="sr-only">
                  Código de Acompanhamento
                </Label>
                <Input
                  id="tracking_code"
                  placeholder="Ex: BL-AB12CD34"
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value.toUpperCase())}
                  className="font-mono text-lg"
                />
              </div>
              <Button type="submit" disabled={loading}>
                {loading ? "A buscar..." : "Buscar"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {notFound && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Nenhum pedido encontrado com este código. Verifique se digitou corretamente.
            </AlertDescription>
          </Alert>
        )}

        {request && (
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>Pedido {request.tracking_code}</CardTitle>
                  <CardDescription>
                    Criado em {new Date(request.created_at).toLocaleDateString("pt-PT", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
                  </CardDescription>
                </div>
                <Badge className={getStatusInfo(request.status).color}>
                  {getStatusInfo(request.status).label}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Status Timeline */}
              <div className={`rounded-lg p-4 border ${getStatusInfo(request.status).color}`}>
                <div className="flex items-start gap-3">
                  {(() => {
                    const StatusIcon = getStatusInfo(request.status).icon;
                    return <StatusIcon className={`h-6 w-6 mt-0.5 ${getStatusInfo(request.status).iconColor}`} />;
                  })()}
                  <div>
                    <p className="font-medium">{getStatusInfo(request.status).label}</p>
                    <p className="text-sm opacity-80">{getStatusInfo(request.status).description}</p>
                  </div>
                </div>
              </div>

              {/* Rejection reason */}
              {request.status === "cancelled" && request.validation_notes && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Motivo:</strong> {request.validation_notes}
                  </AlertDescription>
                </Alert>
              )}

              {/* Request Details */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Hospital</p>
                  <p className="font-medium">{request.hospital_name}</p>
                </div>
                {request.patient_name && (
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Paciente</p>
                    <p className="font-medium">{request.patient_name}</p>
                  </div>
                )}
                {request.blood_type && (
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Tipo Sanguíneo</p>
                    <p className="font-medium">{request.blood_type}</p>
                  </div>
                )}
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Urgência</p>
                  <Badge variant={request.urgency === "critical" || request.urgency === "high" ? "destructive" : "secondary"}>
                    {getUrgencyLabel(request.urgency)}
                  </Badge>
                </div>
              </div>

              {/* Progress Card - Show for approved requests */}
              {request.status !== "pending" && request.status !== "cancelled" && volunteerStats && (
                <>
                  <Separator />
                  <RequestProgressCard
                    confirmedCount={volunteerStats.confirmedCount}
                    donatedCount={volunteerStats.donatedCount}
                    quantityNeeded={request.quantity_needed}
                  />
                </>
              )}

              {/* Timeline */}
              {request.status !== "pending" && request.status !== "cancelled" && timeline.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <div className="flex items-center gap-2 mb-4">
                      <History className="h-5 w-5 text-primary" />
                      <span className="font-medium">Histórico de Actualizações</span>
                    </div>
                    <RequestTimeline events={timeline} />
                  </div>
                </>
              )}

              {/* Actions based on status */}
              {request.status === "cancelled" && (
                <div className="pt-4 border-t">
                  <Button asChild className="w-full">
                    <a href="/request-donation">Submeter Novo Pedido</a>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Precisa de ajuda?{" "}
            <a href="/request-donation" className="text-primary hover:underline">
              Faça uma nova solicitação
            </a>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
