import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Trophy, Star, Heart, Medal, Crown } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface BadgeData {
  id: string;
  achievement_type: string;
  earned_at: string;
}

const BADGE_CONFIG: Record<string, { icon: any; label: string; color: string; description: string }> = {
  first_donation: {
    icon: Heart,
    label: "Primeira Doação",
    color: "text-pink-500",
    description: "Completou sua primeira doação"
  },
  donations_5: {
    icon: Star,
    label: "5 Doações",
    color: "text-yellow-500",
    description: "Realizou 5 doações"
  },
  donations_10: {
    icon: Award,
    label: "10 Doações",
    color: "text-blue-500",
    description: "Realizou 10 doações"
  },
  donations_25: {
    icon: Medal,
    label: "25 Doações",
    color: "text-purple-500",
    description: "Realizou 25 doações"
  },
  donations_50: {
    icon: Trophy,
    label: "50 Doações",
    color: "text-orange-500",
    description: "Realizou 50 doações"
  },
  hero: {
    icon: Crown,
    label: "Herói",
    color: "text-red-600",
    description: "Salvou inúmeras vidas"
  },
  lifesaver: {
    icon: Crown,
    label: "Salvador de Vidas",
    color: "text-amber-600",
    description: "100+ doações realizadas"
  },
  ambassador: {
    icon: Trophy,
    label: "Embaixador",
    color: "text-green-600",
    description: "Promoveu ativamente a doação"
  }
};

interface BadgesListProps {
  donorId: string;
}

export function BadgesList({ donorId }: BadgesListProps) {
  const [badges, setBadges] = useState<BadgeData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBadges();

    const channel = supabase
      .channel("badges-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "badges",
          filter: `donor_id=eq.${donorId}`
        },
        () => fetchBadges()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [donorId]);

  const fetchBadges = async () => {
    try {
      const { data, error } = await supabase
        .from("badges")
        .select("*")
        .eq("donor_id", donorId)
        .order("earned_at", { ascending: false });

      if (error) throw error;
      setBadges(data || []);
    } catch (error) {
      console.error("Error fetching badges:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5" />
            Conquistas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-4">
            Carregando conquistas...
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
            <Award className="h-5 w-5" />
            Conquistas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-4">
            Continue doando para ganhar conquistas!
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Award className="h-5 w-5" />
          Conquistas ({badges.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {badges.map((badge) => {
            const config = BADGE_CONFIG[badge.achievement_type];
            if (!config) return null;

            const Icon = config.icon;

            return (
              <div
                key={badge.id}
                className="group relative flex flex-col items-center p-4 rounded-lg border bg-card hover:shadow-lg transition-all duration-200 hover:scale-105"
              >
                <div className={`p-3 rounded-full bg-background ${config.color} mb-2`}>
                  <Icon className="h-8 w-8" />
                </div>
                <h4 className="font-semibold text-sm text-center mb-1">
                  {config.label}
                </h4>
                <p className="text-xs text-muted-foreground text-center mb-2">
                  {config.description}
                </p>
                <Badge variant="outline" className="text-xs">
                  {new Date(badge.earned_at).toLocaleDateString("pt-AO")}
                </Badge>
                
                {/* Tooltip on hover */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  <div className="bg-popover text-popover-foreground px-3 py-2 rounded-md shadow-lg text-xs whitespace-nowrap">
                    Conquistado em {new Date(badge.earned_at).toLocaleDateString("pt-AO")}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
