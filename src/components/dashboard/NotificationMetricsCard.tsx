import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Bell, Mail, Smartphone, TrendingUp } from "lucide-react";

interface NotificationMetrics {
  totalSentThisWeek: number;
  urgentNotifications: number;
  normalNotifications: number;
  bloodTypeDemand: { type: string; count: number }[];
}

interface NotificationMetricsCardProps {
  metrics: NotificationMetrics;
  loading?: boolean;
}

export function NotificationMetricsCard({ metrics, loading }: NotificationMetricsCardProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Métricas de Notificações
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-32 flex items-center justify-center">
            <div className="animate-pulse text-muted-foreground">Carregando...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalNotifications = metrics.urgentNotifications + metrics.normalNotifications;
  const urgentPercentage = totalNotifications > 0 
    ? (metrics.urgentNotifications / totalNotifications) * 100 
    : 0;

  // Get top 4 blood types by demand
  const topBloodTypes = [...metrics.bloodTypeDemand]
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const maxDemand = topBloodTypes.length > 0 ? topBloodTypes[0].count : 1;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Métricas de Notificações
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 rounded-lg bg-muted/50">
            <p className="text-2xl font-bold">{metrics.totalSentThisWeek}</p>
            <p className="text-xs text-muted-foreground">Esta semana</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-destructive/10">
            <p className="text-2xl font-bold text-destructive">{metrics.urgentNotifications}</p>
            <p className="text-xs text-muted-foreground">Urgentes</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-muted/50">
            <p className="text-2xl font-bold">{metrics.normalNotifications}</p>
            <p className="text-xs text-muted-foreground">Normais</p>
          </div>
        </div>

        {/* Urgency Distribution */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Distribuição de Urgência</span>
            <span className="font-medium">{urgentPercentage.toFixed(0)}% urgentes</span>
          </div>
          <div className="flex h-2 overflow-hidden rounded-full bg-muted">
            <div 
              className="bg-destructive transition-all" 
              style={{ width: `${urgentPercentage}%` }} 
            />
            <div 
              className="bg-primary transition-all" 
              style={{ width: `${100 - urgentPercentage}%` }} 
            />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-destructive" />
              Crítico/Alto
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-primary" />
              Normal
            </span>
          </div>
        </div>

        {/* Blood Type Demand */}
        {topBloodTypes.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Tipos Mais Demandados
            </p>
            <div className="space-y-2">
              {topBloodTypes.map(({ type, count }) => (
                <div key={type} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{type}</span>
                    <span className="text-muted-foreground">{count} pedidos</span>
                  </div>
                  <Progress 
                    value={(count / maxDemand) * 100} 
                    className="h-1.5"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
