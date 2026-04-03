import { Card, CardContent } from "@/components/ui/card";
import { 
  Clock, 
  Megaphone, 
  Bell, 
  TrendingUp,
  TrendingDown,
  CheckCircle2
} from "lucide-react";

interface HospitalStatsCardsProps {
  pendingRequests: number;
  activeCampaigns: number;
  notificationsSentToday: number;
  avgResponseTime?: number;
}

export function HospitalStatsCards({
  pendingRequests,
  activeCampaigns,
  notificationsSentToday,
  avgResponseTime
}: HospitalStatsCardsProps) {
  return (
    <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
      {/* Pedidos Pendentes */}
      <Card className={`hover:shadow-md transition-shadow ${pendingRequests > 0 ? 'border-yellow-500/50' : ''}`}>
        <CardContent className="pt-4 md:pt-6 px-3 md:px-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs md:text-sm font-medium text-muted-foreground">Pedidos Pendentes</p>
              <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2">{pendingRequests}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {pendingRequests === 0 ? (
                  <span className="flex items-center gap-1 text-green-600">
                    <CheckCircle2 className="h-3 w-3" />
                    Tudo em dia
                  </span>
                ) : pendingRequests > 5 ? (
                  <span className="flex items-center gap-1 text-yellow-600">
                    <TrendingUp className="h-3 w-3" />
                    Atenção necessária
                  </span>
                ) : (
                  "Aguardando aprovação"
                )}
              </p>
            </div>
            <div className={`p-2 md:p-3 rounded-lg shrink-0 ${pendingRequests > 5 ? 'bg-yellow-500/10' : 'bg-muted'}`}>
              <Clock className={`h-5 w-5 md:h-6 md:w-6 ${pendingRequests > 5 ? 'text-yellow-600' : 'text-muted-foreground'}`} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Campanhas Ativas */}
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="pt-4 md:pt-6 px-3 md:px-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs md:text-sm font-medium text-muted-foreground">Campanhas Ativas</p>
              <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2">{activeCampaigns}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {activeCampaigns === 0 ? "Nenhuma campanha ativa" : "Em andamento"}
              </p>
            </div>
            <div className="p-2 md:p-3 bg-muted rounded-lg shrink-0">
              <Megaphone className="h-5 w-5 md:h-6 md:w-6 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notificações Enviadas */}
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="pt-4 md:pt-6 px-3 md:px-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs md:text-sm font-medium text-muted-foreground">Notificações Hoje</p>
              <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2">{notificationsSentToday}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {avgResponseTime ? (
                  <span className="flex items-center gap-1">
                    <TrendingDown className="h-3 w-3 text-green-600" />
                    ~{avgResponseTime}h resposta
                  </span>
                ) : (
                  "Doadores notificados"
                )}
              </p>
            </div>
            <div className="p-2 md:p-3 bg-muted rounded-lg shrink-0">
              <Bell className="h-5 w-5 md:h-6 md:w-6 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
