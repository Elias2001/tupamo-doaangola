import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, CheckCircle, Users, Building, Droplets, XCircle } from "lucide-react";

interface Request {
  id: string;
  hospital_name: string;
  blood_type: string;
  quantity_needed: number;
  urgency: string;
  status: string;
  source: string;
  patient_name?: string;
  reason?: string;
  city?: string;
  contact_phone?: string;
  contact_email?: string;
  contact_info?: string;
  tracking_code?: string;
  created_at: string;
  required_by?: string;
  validation_notes?: string;
  donations_count?: number;
  organization_id?: string;
}

interface RequestCardProps {
  request: Request;
  canManage: boolean;
  onApprove: (id: string, bloodType: string) => void;
  onReject: (request: Request) => void;
  onEdit: (request: Request) => void;
}

export function RequestCard({ request, canManage, onApprove, onReject, onEdit }: RequestCardProps) {
  const navigate = useNavigate();

  const getUrgencyBadge = (urgency: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline" | "warning"; label: string }> = {
      low: { variant: "secondary", label: "Baixa" },
      medium: { variant: "default", label: "Média" },
      high: { variant: "warning", label: "Alta" },
      critical: { variant: "destructive", label: "Crítica" },
    };
    const { variant, label } = config[urgency] || { variant: "default", label: urgency };
    return (
      <Badge variant={variant}>
        {(urgency === "critical" || urgency === "high") && <AlertTriangle className="h-3 w-3 mr-1" />}
        {label}
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string; className?: string }> = {
      pending: { variant: "secondary", label: "Pendente" },
      approved: { variant: "default", label: "Aprovado", className: "bg-green-600" },
      completed: { variant: "outline", label: "Concluído", className: "bg-success text-white border-success" },
      delivered: { variant: "outline", label: "Entregue", className: "bg-success text-white border-success" },
      cancelled: { variant: "destructive", label: "Rejeitado" },
    };
    const { variant, label, className } = config[status] || { variant: "default", label: status };
    return <Badge variant={variant} className={className}>{label}</Badge>;
  };

  return (
    <Card className={request.source === "family" ? "border-l-4 border-l-purple-500" : ""}>
      <CardContent className="pt-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex-1 space-y-3">
            {/* Header with badges */}
            <div className="flex items-center gap-2 flex-wrap">
              {request.source === "family" ? (
                <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300">
                  <Users className="h-3 w-3 mr-1" />
                  Familiar
                </Badge>
              ) : (
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300">
                  <Building className="h-3 w-3 mr-1" />
                  Hospital
                </Badge>
              )}
              <h3 className="font-semibold text-lg">{request.hospital_name}</h3>
              {getStatusBadge(request.status)}
              {getUrgencyBadge(request.urgency)}
            </div>

            {/* Donation Progress */}
            {(request.status === "approved" || request.status === "completed") && (
              <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <Droplets className="h-4 w-4 text-red-500" />
                    <span>Progresso de Doações</span>
                  </div>
                  <span className={`text-sm font-bold ${
                    (request.donations_count || 0) >= request.quantity_needed 
                      ? "text-green-600" 
                      : "text-muted-foreground"
                  }`}>
                    {request.donations_count || 0}/{request.quantity_needed}
                  </span>
                </div>
                <Progress 
                  value={Math.min(((request.donations_count || 0) / request.quantity_needed) * 100, 100)} 
                  className="h-2"
                />
                {(request.donations_count || 0) >= request.quantity_needed && (
                  <p className="text-xs text-green-600 font-medium flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" />
                    Meta atingida!
                  </p>
                )}
              </div>
            )}

            {/* Details grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Tipo Sanguíneo:</span>
                <span className="ml-2 font-medium">{request.blood_type}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Quantidade:</span>
                <span className="ml-2 font-medium">{request.quantity_needed} unid.</span>
              </div>
              {request.patient_name && (
                <div>
                  <span className="text-muted-foreground">Paciente:</span>
                  <span className="ml-2 font-medium">{request.patient_name}</span>
                </div>
              )}
              {request.city && (
                <div>
                  <span className="text-muted-foreground">Cidade:</span>
                  <span className="ml-2 font-medium">{request.city}</span>
                </div>
              )}
              {request.required_by && (
                <div>
                  <span className="text-muted-foreground">Necessário até:</span>
                  <span className="ml-2 font-medium">
                    {new Date(request.required_by).toLocaleDateString("pt-AO")}
                  </span>
                </div>
              )}
              <div>
                <span className="text-muted-foreground">Criado em:</span>
                <span className="ml-2 font-medium">
                  {new Date(request.created_at).toLocaleDateString("pt-AO")}
                </span>
              </div>
            </div>

            {request.reason && (
              <div className="text-sm">
                <span className="text-muted-foreground">Motivo:</span>
                <p className="mt-1">{request.reason}</p>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 lg:flex-col">
            {canManage && request.status === "pending" && (
              <>
                <Button
                  size="sm"
                  onClick={() => onApprove(request.id, request.blood_type)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Aprovar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onReject(request)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <XCircle className="h-4 w-4 mr-1" />
                  Rejeitar
                </Button>
              </>
            )}
            {canManage && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/requests/${request.id}/volunteers`)}
                >
                  <Users className="h-4 w-4 mr-1" />
                  Voluntários
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onEdit(request)}
                >
                  Editar
                </Button>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
