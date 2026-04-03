import { AlertCircle, AlertTriangle, Scale, Calendar, Heart } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface EligibilityAlertsProps {
  weightKg: number | null;
  dateOfBirth: string;
  hasChronicConditions: boolean;
  chronicConditionsNotes: string | null;
}

interface AlertItem {
  type: "error" | "warning";
  icon: React.ReactNode;
  title: string;
  description: string;
}

export function EligibilityAlerts({
  weightKg,
  dateOfBirth,
  hasChronicConditions,
  chronicConditionsNotes,
}: EligibilityAlertsProps) {
  const alerts: AlertItem[] = [];

  // Calculate age
  const birth = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }

  // Weight alert - under 50kg is blocking
  if (weightKg !== null && weightKg < 50) {
    alerts.push({
      type: "error",
      icon: <Scale className="h-4 w-4" />,
      title: "Peso inferior a 50kg",
      description: `Peso declarado: ${weightKg}kg. Mínimo requerido: 50kg.`,
    });
  }

  // Age alerts
  if (age < 16) {
    alerts.push({
      type: "error",
      icon: <Calendar className="h-4 w-4" />,
      title: "Idade inferior a 16 anos",
      description: `Idade: ${age} anos. Mínimo permitido: 16 anos.`,
    });
  } else if (age > 69) {
    alerts.push({
      type: "error",
      icon: <Calendar className="h-4 w-4" />,
      title: "Idade superior a 69 anos",
      description: `Idade: ${age} anos. Máximo permitido: 69 anos.`,
    });
  } else if (age >= 16 && age < 18) {
    alerts.push({
      type: "warning",
      icon: <Calendar className="h-4 w-4" />,
      title: "Menor de idade",
      description: `Idade: ${age} anos. Requer autorização de responsável.`,
    });
  } else if (age >= 60 && age <= 69) {
    alerts.push({
      type: "warning",
      icon: <Calendar className="h-4 w-4" />,
      title: "Doador sénior",
      description: `Idade: ${age} anos. Atenção especial na avaliação.`,
    });
  }

  // Chronic conditions alert
  if (hasChronicConditions) {
    alerts.push({
      type: "warning",
      icon: <Heart className="h-4 w-4" />,
      title: "Condições crónicas declaradas",
      description: chronicConditionsNotes || "Verificar detalhes das condições.",
    });
  }

  if (alerts.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <AlertCircle className="h-4 w-4 text-yellow-500" />
        <span>Alertas de Elegibilidade ({alerts.length})</span>
      </div>
      
      <div className="space-y-2">
        {alerts.map((alert, index) => (
          <Alert
            key={index}
            variant={alert.type === "error" ? "destructive" : "default"}
            className={
              alert.type === "error"
                ? "border-red-500/50 bg-red-500/10"
                : "border-yellow-500/50 bg-yellow-500/10"
            }
          >
            <div className="flex items-start gap-2">
              <span className={alert.type === "error" ? "text-red-500" : "text-yellow-600"}>
                {alert.icon}
              </span>
              <div className="flex-1">
                <AlertTitle className={`text-sm font-medium ${
                  alert.type === "error" ? "text-red-600" : "text-yellow-700"
                }`}>
                  {alert.type === "error" ? "🔴" : "🟡"} {alert.title}
                </AlertTitle>
                <AlertDescription className="text-xs text-muted-foreground mt-1">
                  {alert.description}
                </AlertDescription>
              </div>
            </div>
          </Alert>
        ))}
      </div>
    </div>
  );
}
