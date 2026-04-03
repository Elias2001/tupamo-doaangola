import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Award, Heart, Star, Crown, Shield } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface Badge {
  id: string;
  achievement_type: string;
  earned_at: string;
}

interface RecentBadgesCardProps {
  badges: Badge[];
  loading?: boolean;
}

const BADGE_CONFIG: Record<string, { icon: any; label: string; color: string; description: string }> = {
  first_donation: {
    icon: Heart,
    label: "Primeira Doação",
    color: "text-rose-600",
    description: "Completou sua primeira doação",
  },
  donations_5: {
    icon: Award,
    label: "5 Doações",
    color: "text-blue-600",
    description: "Completou 5 doações",
  },
  donations_10: {
    icon: Star,
    label: "10 Doações",
    color: "text-purple-600",
    description: "Completou 10 doações",
  },
  donations_25: {
    icon: Trophy,
    label: "25 Doações",
    color: "text-amber-600",
    description: "Completou 25 doações",
  },
  donations_50: {
    icon: Crown,
    label: "50 Doações",
    color: "text-yellow-600",
    description: "Completou 50 doações",
  },
  hero: {
    icon: Shield,
    label: "Herói",
    color: "text-orange-600",
    description: "Herói da doação de sangue",
  },
  lifesaver: {
    icon: Shield,
    label: "Salvador de Vidas",
    color: "text-red-600",
    description: "Completou 100+ doações",
  },
};

export function RecentBadgesCard({ badges, loading }: RecentBadgesCardProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Conquistas Recentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (badges.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Conquistas Recentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              Continue doando para desbloquear conquistas!
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5" />
          Conquistas Recentes
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-4">
          {badges.slice(0, 3).map((badge) => {
            const config = BADGE_CONFIG[badge.achievement_type];
            if (!config) return null;

            const Icon = config.icon;

            return (
              <TooltipProvider key={badge.id}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer">
                      <div className={`p-3 rounded-full bg-background ${config.color}`}>
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-medium">{config.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(badge.earned_at).toLocaleDateString("pt-PT")}
                        </p>
                      </div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{config.description}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
