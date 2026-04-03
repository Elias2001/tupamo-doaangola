import { Card, CardContent } from "@/components/ui/card";
import { Megaphone, CheckCircle, FileEdit, Users } from "lucide-react";

interface CampaignStatsCardsProps {
  activeCount: number;
  completedCount: number;
  draftCount: number;
  totalParticipants: number;
  successRate: number;
  averageParticipants: number;
}

export function CampaignStatsCards({
  activeCount,
  completedCount,
  draftCount,
  totalParticipants,
  successRate,
  averageParticipants,
}: CampaignStatsCardsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Active Campaigns */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Campanhas Ativas
              </p>
              <p className="text-2xl font-bold">{activeCount}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {activeCount > 0 ? "Em andamento" : "Nenhuma ativa"}
              </p>
            </div>
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Megaphone className="h-6 w-6 text-primary" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Completed Campaigns */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Concluídas
              </p>
              <p className="text-2xl font-bold">{completedCount}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {successRate > 0 ? `${successRate.toFixed(0)}% atingiram a meta` : "Sem dados"}
              </p>
            </div>
            <div className="h-12 w-12 rounded-full bg-green-500/10 flex items-center justify-center">
              <CheckCircle className="h-6 w-6 text-green-500" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Draft Campaigns */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Rascunhos
              </p>
              <p className="text-2xl font-bold">{draftCount}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {draftCount > 0 ? "Pendentes de publicação" : "Nenhum rascunho"}
              </p>
            </div>
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
              <FileEdit className="h-6 w-6 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Total Participants */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Total Participantes
              </p>
              <p className="text-2xl font-bold">{totalParticipants}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {averageParticipants > 0
                  ? `Média: ${averageParticipants.toFixed(1)} por campanha`
                  : "Sem participantes"}
              </p>
            </div>
            <div className="h-12 w-12 rounded-full bg-blue-500/10 flex items-center justify-center">
              <Users className="h-6 w-6 text-blue-500" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
