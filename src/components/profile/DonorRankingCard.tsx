import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Medal, Crown, Star, TrendingUp } from "lucide-react";
import { useDonorRanking, getLevelColor, getLevelName } from "@/hooks/useDonorRanking";
import { useAuth } from "@/contexts/AuthContext";

interface DonorRankingCardProps {
  donorId: string;
}

export function DonorRankingCard({ donorId }: DonorRankingCardProps) {
  const { profile } = useAuth();
  const { data: ranking, isLoading, error } = useDonorRanking(10);

  if (error) {
    return null;
  }

  const currentUserRank = ranking?.find((item) => item.id === donorId);
  const topDonors = ranking?.slice(0, 5) || [];

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="h-5 w-5 text-yellow-500" />;
      case 2:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 3:
        return <Medal className="h-5 w-5 text-amber-600" />;
      default:
        return <Star className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-primary" />
          Ranking de Doadores
        </CardTitle>
        {currentUserRank && (
          <Badge variant="outline" className="flex items-center gap-1">
            <TrendingUp className="h-3 w-3" />
            Sua posição: #{currentUserRank.rank}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="flex-1 space-y-1">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <Skeleton className="h-6 w-16" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Top 5 Donors */}
            <div className="space-y-2">
              {topDonors.map((donor) => {
                const isCurrentUser = donor.id === donorId;
                return (
                  <div
                    key={donor.id}
                    className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                      isCurrentUser
                        ? "bg-primary/10 border border-primary/20"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted">
                      {getRankIcon(donor.rank)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium truncate ${isCurrentUser ? "text-primary" : ""}`}>
                        {isCurrentUser ? `${donor.full_name} (Você)` : donor.full_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {donor.city} • {donor.total_donations} doações
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`${getLevelColor(donor.level)} text-xs`}>
                        {getLevelName(donor.level)}
                      </Badge>
                      <span className="text-sm font-bold text-muted-foreground">
                        {donor.points} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Current user position if not in top 5 */}
            {currentUserRank && currentUserRank.rank > 5 && (
              <div className="pt-2 border-t">
                <p className="text-xs text-muted-foreground mb-2">Sua posição no ranking:</p>
                <div className="flex items-center gap-3 p-2 rounded-lg bg-primary/10 border border-primary/20">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/20">
                    <span className="text-sm font-bold text-primary">#{currentUserRank.rank}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-primary truncate">
                      {currentUserRank.full_name} (Você)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {currentUserRank.city} • {currentUserRank.total_donations} doações
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={`${getLevelColor(currentUserRank.level)} text-xs`}>
                      {getLevelName(currentUserRank.level)}
                    </Badge>
                    <span className="text-sm font-bold text-muted-foreground">
                      {currentUserRank.points} pts
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Motivational message */}
            {currentUserRank && (
              <div className="pt-2 text-center">
                <p className="text-xs text-muted-foreground">
                  {currentUserRank.rank === 1
                    ? "🏆 Parabéns! Você está em primeiro lugar!"
                    : currentUserRank.rank <= 3
                    ? "🔥 Excelente! Continue doando para manter sua posição!"
                    : currentUserRank.rank <= 10
                    ? "💪 Ótimo trabalho! Você está no top 10!"
                    : "🌟 Continue doando para subir no ranking!"}
                </p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
