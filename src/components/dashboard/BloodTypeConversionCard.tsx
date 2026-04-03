import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, Clock, Users, Zap } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface ConversionStats {
  blood_type: string;
  total_volunteers: number;
  notified_volunteers: number;
  organic_volunteers: number;
  avg_response_minutes: number | null;
  min_response_minutes: number | null;
  max_response_minutes: number | null;
}

export function BloodTypeConversionCard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['blood-type-conversion-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blood_type_conversion_stats')
        .select('*');
      
      if (error) throw error;
      return data as ConversionStats[];
    },
  });

  const formatTime = (minutes: number | null) => {
    if (minutes === null) return '-';
    if (minutes < 60) return `${minutes}min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}min` : `${hours}h`;
  };

  const getConversionColor = (rate: number) => {
    if (rate >= 70) return 'text-green-600';
    if (rate >= 40) return 'text-yellow-600';
    return 'text-orange-600';
  };

  const totalVolunteers = stats?.reduce((acc, s) => acc + (s.total_volunteers || 0), 0) || 0;
  const totalNotified = stats?.reduce((acc, s) => acc + (s.notified_volunteers || 0), 0) || 0;
  const overallConversion = totalVolunteers > 0 ? (totalNotified / totalVolunteers) * 100 : 0;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Taxa de Conversão por Tipo Sanguíneo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!stats || stats.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Taxa de Conversão por Tipo Sanguíneo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>Ainda não há dados de voluntariado suficientes.</p>
            <p className="text-sm">As estatísticas aparecerão quando doadores começarem a se voluntariar.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Taxa de Conversão por Tipo Sanguíneo
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 rounded-lg bg-primary/10 border border-primary/20">
            <p className="text-2xl font-bold text-primary">{totalVolunteers}</p>
            <p className="text-xs text-muted-foreground">Total Voluntários</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-muted/50 border">
            <p className="text-2xl font-bold">{totalNotified}</p>
            <p className="text-xs text-muted-foreground">Via Notificação</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-muted/50 border">
            <p className={`text-2xl font-bold ${getConversionColor(overallConversion)}`}>
              {overallConversion.toFixed(0)}%
            </p>
            <p className="text-xs text-muted-foreground">Taxa Global</p>
          </div>
        </div>

        {/* Per Blood Type Stats */}
        <div className="space-y-3">
          <p className="text-sm font-medium text-muted-foreground">Por Tipo Sanguíneo</p>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
            {stats.map((stat) => {
              const conversionRate = stat.total_volunteers > 0
                ? (stat.notified_volunteers / stat.total_volunteers) * 100
                : 0;

              return (
                <TooltipProvider key={stat.blood_type}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="p-3 rounded-lg border bg-card hover:bg-muted/30 transition-colors cursor-help">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="font-bold text-sm">
                              {stat.blood_type}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {stat.total_volunteers} voluntário{stat.total_volunteers !== 1 ? 's' : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            {stat.avg_response_minutes !== null && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                {formatTime(stat.avg_response_minutes)}
                              </div>
                            )}
                            <span className={`font-semibold ${getConversionColor(conversionRate)}`}>
                              {conversionRate.toFixed(0)}%
                            </span>
                          </div>
                        </div>
                        <Progress value={conversionRate} className="h-2" />
                        <div className="flex justify-between mt-1 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Zap className="h-3 w-3" />
                            {stat.notified_volunteers} notificados
                          </span>
                          <span>{stat.organic_volunteers} orgânicos</span>
                        </div>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="max-w-xs">
                      <div className="space-y-1 text-xs">
                        <p><strong>Tempo médio de resposta:</strong> {formatTime(stat.avg_response_minutes)}</p>
                        <p><strong>Mais rápido:</strong> {formatTime(stat.min_response_minutes)}</p>
                        <p><strong>Mais lento:</strong> {formatTime(stat.max_response_minutes)}</p>
                        <p className="pt-1 text-muted-foreground">
                          "Orgânicos" são voluntários que não receberam notificação prévia.
                        </p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="pt-2 border-t text-xs text-muted-foreground">
          <p className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-green-500" /> ≥70% excelente
            <span className="h-2 w-2 rounded-full bg-yellow-500 ml-2" /> ≥40% bom
            <span className="h-2 w-2 rounded-full bg-orange-500 ml-2" /> &lt;40% melhorar
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
