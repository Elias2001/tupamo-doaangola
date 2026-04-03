import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Users, MapPin, Bell, BellOff, Filter, TrendingUp } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface NotificationReachStats {
  totalEligibleDonors: number;
  donorsNotified: number;
  donorsTooFar: number;
  donorsEmailDisabled: number;
  donorsUrgencyFiltered: number;
  avgDistanceKm: number | null;
  minDistanceKm: number | null;
  maxDistanceKm: number | null;
  recentStats: {
    hospital_name: string;
    blood_type: string;
    urgency: string;
    donors_notified: number;
    total_eligible_donors: number;
    created_at: string;
  }[];
}

interface NotificationReachCardProps {
  stats: NotificationReachStats;
  loading?: boolean;
}

export function NotificationReachCard({ stats, loading }: NotificationReachCardProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Users className="h-5 w-5" />
            Alcance das Notificações
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 flex items-center justify-center">
            <div className="animate-pulse text-muted-foreground">Carregando...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const reachPercentage = stats.totalEligibleDonors > 0 
    ? (stats.donorsNotified / stats.totalEligibleDonors) * 100 
    : 0;

  const notReachedTotal = stats.donorsTooFar + stats.donorsEmailDisabled + stats.donorsUrgencyFiltered;
  const tooFarPercentage = stats.totalEligibleDonors > 0 
    ? (stats.donorsTooFar / stats.totalEligibleDonors) * 100 
    : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <Users className="h-5 w-5" />
          Alcance das Notificações
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Main reach stats */}
        <div className="grid grid-cols-2 gap-4">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="text-center p-4 rounded-lg bg-primary/10 border border-primary/20 cursor-help">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <Bell className="h-4 w-4 text-primary" />
                    <p className="text-2xl font-bold text-primary">{stats.donorsNotified}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">Notificados</p>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>Doadores que receberam notificações por email</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="text-center p-4 rounded-lg bg-muted/50 border cursor-help">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <p className="text-2xl font-bold">{stats.totalEligibleDonors}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">Elegíveis</p>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>Total de doadores elegíveis compatíveis</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* Reach progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Taxa de Alcance</span>
            <span className="font-semibold text-primary">{reachPercentage.toFixed(1)}%</span>
          </div>
          <Progress value={reachPercentage} className="h-3" />
        </div>

        {/* Why not reached breakdown */}
        {notReachedTotal > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground">
              Doadores não alcançados ({notReachedTotal})
            </p>
            <div className="space-y-2">
              {stats.donorsTooFar > 0 && (
                <div className="flex items-center justify-between text-sm p-2 rounded bg-orange-500/10">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-orange-500" />
                    <span>Muito longe</span>
                  </div>
                  <Badge variant="outline" className="bg-orange-500/10 text-orange-600 border-orange-200">
                    {stats.donorsTooFar} ({tooFarPercentage.toFixed(0)}%)
                  </Badge>
                </div>
              )}
              {stats.donorsEmailDisabled > 0 && (
                <div className="flex items-center justify-between text-sm p-2 rounded bg-muted/50">
                  <div className="flex items-center gap-2">
                    <BellOff className="h-4 w-4 text-muted-foreground" />
                    <span>Email desativado</span>
                  </div>
                  <Badge variant="outline">
                    {stats.donorsEmailDisabled}
                  </Badge>
                </div>
              )}
              {stats.donorsUrgencyFiltered > 0 && (
                <div className="flex items-center justify-between text-sm p-2 rounded bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                    <span>Filtro de urgência</span>
                  </div>
                  <Badge variant="outline">
                    {stats.donorsUrgencyFiltered}
                  </Badge>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Distance stats */}
        {stats.avgDistanceKm !== null && (
          <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-200/50">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium">Estatísticas de Distância</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <div>
                <p className="font-semibold text-blue-600">{stats.minDistanceKm?.toFixed(1)}km</p>
                <p className="text-xs text-muted-foreground">Mínima</p>
              </div>
              <div>
                <p className="font-semibold text-blue-600">{stats.avgDistanceKm?.toFixed(1)}km</p>
                <p className="text-xs text-muted-foreground">Média</p>
              </div>
              <div>
                <p className="font-semibold text-blue-600">{stats.maxDistanceKm?.toFixed(1)}km</p>
                <p className="text-xs text-muted-foreground">Máxima</p>
              </div>
            </div>
          </div>
        )}

        {/* Recent notifications list */}
        {stats.recentStats.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Últimas Notificações</p>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {stats.recentStats.slice(0, 5).map((stat, idx) => (
                <div 
                  key={idx} 
                  className="flex items-center justify-between text-xs p-2 rounded border bg-background"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Badge 
                      variant={stat.urgency === 'critical' ? 'destructive' : stat.urgency === 'high' ? 'default' : 'secondary'}
                      className="text-xs shrink-0"
                    >
                      {stat.blood_type}
                    </Badge>
                    <span className="truncate text-muted-foreground">{stat.hospital_name}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <span className="font-medium text-primary">{stat.donors_notified}</span>
                    <span className="text-muted-foreground">/</span>
                    <span>{stat.total_eligible_donors}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
