import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { 
  Droplets, 
  MapPin, 
  Calendar, 
  Phone, 
  Mail, 
  CheckCircle, 
  Clock, 
  XCircle, 
  Pause, 
  Award,
  User
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface VolunteerCardProps {
  volunteer: {
    id: string;
    status: string;
    scheduled_date: string | null;
    rejection_reason: string | null;
    outcome: string | null;
    hospital_notes: string | null;
    created_at: string;
    confirmed_at: string | null;
    distance_km?: number | null;
    donor: {
      blood_type: string;
      last_donation_date: string | null;
      is_eligible: boolean;
      total_donations: number;
      city: string;
      profile: {
        full_name: string;
        email: string;
        phone: string | null;
      };
    };
  };
  requestBloodType: string;
  canManage: boolean;
  onSchedule: () => void;
  onReject: () => void;
  onHold: () => void;
  onContact: () => void;
  onRegisterOutcome: () => void;
}

const bloodCompatibility: Record<string, string[]> = {
  "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
  "AB-": ["A-", "B-", "AB-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "A-": ["A-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "O+": ["O+", "O-"],
  "O-": ["O-"],
};

export function VolunteerCard({
  volunteer,
  requestBloodType,
  canManage,
  onSchedule,
  onReject,
  onHold,
  onContact,
  onRegisterOutcome,
}: VolunteerCardProps) {
  const donor = volunteer.donor;
  const profile = donor?.profile;
  
  const isCompatible = bloodCompatibility[requestBloodType]?.includes(donor?.blood_type);
  const daysSinceLastDonation = donor?.last_donation_date 
    ? Math.floor((Date.now() - new Date(donor.last_donation_date).getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "available":
        return { label: "Disponível", variant: "default" as const, icon: Clock };
      case "contacted":
        return { label: "Contactado", variant: "secondary" as const, icon: Phone };
      case "on_hold":
        return { label: "Em Espera", variant: "outline" as const, icon: Pause };
      case "confirmed":
        return { label: "Confirmado", variant: "default" as const, icon: CheckCircle };
      case "rejected":
        return { label: "Recusado", variant: "destructive" as const, icon: XCircle };
      case "completed":
        return { label: "Concluído", variant: "secondary" as const, icon: CheckCircle };
      default:
        return { label: status, variant: "outline" as const, icon: Clock };
    }
  };

  const getOutcomeConfig = (outcome: string) => {
    switch (outcome) {
      case "donated":
        return { label: "Doou", color: "text-green-600 bg-green-100" };
      case "no_show":
        return { label: "Não Compareceu", color: "text-red-600 bg-red-100" };
      case "deferred":
        return { label: "Adiado", color: "text-yellow-600 bg-yellow-100" };
      case "cancelled":
        return { label: "Cancelado", color: "text-muted-foreground bg-muted" };
      default:
        return null;
    }
  };

  const statusConfig = getStatusConfig(volunteer.status);
  const StatusIcon = statusConfig.icon;
  const outcomeConfig = volunteer.outcome ? getOutcomeConfig(volunteer.outcome) : null;

  return (
    <Card className={`transition-all ${
      volunteer.status === "confirmed" ? "ring-2 ring-green-500/50" : ""
    } ${!donor?.is_eligible ? "opacity-75" : ""}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">{profile?.full_name || "Doador"}</h3>
              <p className="text-sm text-muted-foreground">
                {formatDistanceToNow(new Date(volunteer.created_at), { addSuffix: true, locale: ptBR })}
              </p>
            </div>
          </div>
          <Badge variant={statusConfig.variant} className="flex items-center gap-1">
            <StatusIcon className="h-3 w-3" />
            {statusConfig.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Donor Info Grid */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2">
            <Droplets className={`h-4 w-4 ${isCompatible ? "text-green-600" : "text-destructive"}`} />
            <span className="font-medium">{donor?.blood_type}</span>
            {isCompatible ? (
              <Badge variant="outline" className="text-xs text-green-600 border-green-600">Compatível</Badge>
            ) : (
              <Badge variant="outline" className="text-xs text-destructive border-destructive">Incompatível</Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-primary" />
            <span>{donor?.total_donations || 0} doações</span>
          </div>
          {donor?.city && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span className="truncate">{donor.city}</span>
            </div>
          )}
          {volunteer.distance_km !== null && volunteer.distance_km !== undefined && (
            <div className="flex items-center gap-2">
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                volunteer.distance_km < 10 ? "bg-green-100 text-green-700" :
                volunteer.distance_km < 50 ? "bg-yellow-100 text-yellow-700" :
                "bg-red-100 text-red-700"
              }`}>
                {volunteer.distance_km < 1 ? "< 1 km" : `~${Math.round(volunteer.distance_km)} km`}
              </span>
            </div>
          )}
        </div>

        {/* Eligibility Status */}
        <div className={`p-2 rounded-lg text-sm ${
          donor?.is_eligible ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
        }`}>
          {donor?.is_eligible ? (
            <span className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              Elegível para doar
              {daysSinceLastDonation !== null && daysSinceLastDonation > 0 && (
                <span className="text-xs">({daysSinceLastDonation} dias desde última doação)</span>
              )}
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <XCircle className="h-4 w-4" />
              Não elegível no momento
              {daysSinceLastDonation !== null && (
                <span className="text-xs">(última doação há {daysSinceLastDonation} dias)</span>
              )}
            </span>
          )}
        </div>

        {/* Contact Info */}
        <div className="space-y-1 text-sm text-muted-foreground">
          {profile?.email && (
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              <span className="truncate">{profile.email}</span>
            </div>
          )}
          {profile?.phone && (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4" />
              <span>{profile.phone}</span>
            </div>
          )}
        </div>

        {/* Scheduled Date */}
        {volunteer.scheduled_date && (
          <div className="p-2 rounded-lg bg-primary/10 text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              <span>Agendado: {new Date(volunteer.scheduled_date).toLocaleString("pt-PT")}</span>
            </div>
          </div>
        )}

        {/* Rejection Reason */}
        {volunteer.status === "rejected" && volunteer.rejection_reason && (
          <div className="p-2 rounded-lg bg-destructive/10 text-sm text-destructive">
            <strong>Motivo:</strong> {volunteer.rejection_reason}
          </div>
        )}

        {/* Outcome */}
        {outcomeConfig && (
          <div className={`p-2 rounded-lg text-sm ${outcomeConfig.color}`}>
            <strong>Resultado:</strong> {outcomeConfig.label}
            {volunteer.hospital_notes && <p className="mt-1 text-xs">{volunteer.hospital_notes}</p>}
          </div>
        )}

        {/* Action Buttons */}
        {canManage && (
          <div className="flex flex-wrap gap-2 pt-2 border-t">
            {volunteer.status === "available" && (
              <>
                <Button size="sm" variant="outline" onClick={onContact}>
                  <Phone className="h-4 w-4 mr-1" />
                  Contactar
                </Button>
                <Button size="sm" onClick={onSchedule}>
                  <Calendar className="h-4 w-4 mr-1" />
                  Agendar
                </Button>
              </>
            )}
            {volunteer.status === "contacted" && (
              <>
                <Button size="sm" onClick={onSchedule}>
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Confirmar
                </Button>
                <Button size="sm" variant="outline" onClick={onHold}>
                  <Pause className="h-4 w-4 mr-1" />
                  Espera
                </Button>
                <Button size="sm" variant="destructive" onClick={onReject}>
                  <XCircle className="h-4 w-4 mr-1" />
                  Recusar
                </Button>
              </>
            )}
            {volunteer.status === "on_hold" && (
              <>
                <Button size="sm" onClick={onSchedule}>
                  <Calendar className="h-4 w-4 mr-1" />
                  Agendar
                </Button>
                <Button size="sm" variant="destructive" onClick={onReject}>
                  <XCircle className="h-4 w-4 mr-1" />
                  Recusar
                </Button>
              </>
            )}
            {volunteer.status === "confirmed" && !volunteer.outcome && (
              <Button size="sm" onClick={onRegisterOutcome}>
                <CheckCircle className="h-4 w-4 mr-1" />
                Registar Resultado
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}