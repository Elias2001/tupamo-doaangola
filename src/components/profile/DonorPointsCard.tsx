import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Star, Trophy, Gem, Award, Crown, Gift } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

interface DonorPointsCardProps {
  points: number;
  totalDonations: number;
}

interface LevelInfo {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  minPoints: number;
  maxPoints: number;
  color: string;
  bgColor: string;
}

const levels: LevelInfo[] = [
  { name: "Bronze", icon: Award, minPoints: 0, maxPoints: 999, color: "text-amber-700", bgColor: "bg-amber-100 dark:bg-amber-900/30" },
  { name: "Prata", icon: Star, minPoints: 1000, maxPoints: 2499, color: "text-slate-500", bgColor: "bg-slate-100 dark:bg-slate-800/50" },
  { name: "Ouro", icon: Trophy, minPoints: 2500, maxPoints: 4999, color: "text-yellow-500", bgColor: "bg-yellow-100 dark:bg-yellow-900/30" },
  { name: "Diamante", icon: Gem, minPoints: 5000, maxPoints: Infinity, color: "text-cyan-500", bgColor: "bg-cyan-100 dark:bg-cyan-900/30" },
];

function getLevel(points: number): LevelInfo {
  return levels.find(l => points >= l.minPoints && points <= l.maxPoints) || levels[0];
}

function getNextLevel(points: number): LevelInfo | null {
  const currentIndex = levels.findIndex(l => points >= l.minPoints && points <= l.maxPoints);
  return currentIndex < levels.length - 1 ? levels[currentIndex + 1] : null;
}

function getProgressToNextLevel(points: number): number {
  const currentLevel = getLevel(points);
  const nextLevel = getNextLevel(points);
  
  if (!nextLevel) return 100;
  
  const pointsInCurrentLevel = points - currentLevel.minPoints;
  const pointsNeeded = nextLevel.minPoints - currentLevel.minPoints;
  
  return Math.min(100, Math.round((pointsInCurrentLevel / pointsNeeded) * 100));
}

export function DonorPointsCard({ points, totalDonations }: DonorPointsCardProps) {
  const currentLevel = getLevel(points);
  const nextLevel = getNextLevel(points);
  const progress = getProgressToNextLevel(points);
  const LevelIcon = currentLevel.icon;
  
  const pointsToNext = nextLevel ? nextLevel.minPoints - points : 0;

  return (
    <Card className="overflow-hidden">
      <CardHeader className={cn("pb-2", currentLevel.bgColor)}>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Crown className="h-5 w-5" />
            Sistema de Pontos
          </CardTitle>
          <div className={cn("p-2 rounded-full", currentLevel.bgColor)}>
            <LevelIcon className={cn("h-6 w-6", currentLevel.color)} />
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Nível Atual</p>
            <p className={cn("text-2xl font-bold", currentLevel.color)}>{currentLevel.name}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Pontos</p>
            <p className="text-2xl font-bold">{points.toLocaleString()}</p>
          </div>
        </div>

        {nextLevel && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progresso para {nextLevel.name}</span>
              <span className="font-medium">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground text-center">
              Faltam <span className="font-semibold">{pointsToNext.toLocaleString()}</span> pontos
            </p>
          </div>
        )}

        {!nextLevel && (
          <div className="text-center py-2">
            <p className="text-sm text-muted-foreground">
              🎉 Você alcançou o nível máximo!
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 pt-2 border-t">
          <div className="text-center">
            <p className="text-2xl font-bold text-primary">{totalDonations}</p>
            <p className="text-xs text-muted-foreground">Doações</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-primary">{Math.floor(totalDonations * 3)}</p>
            <p className="text-xs text-muted-foreground">Vidas Impactadas</p>
          </div>
        </div>

        <div className="bg-muted/50 rounded-lg p-3 space-y-1">
          <p className="text-xs font-medium">Como ganhar pontos:</p>
          <ul className="text-xs text-muted-foreground space-y-0.5">
            <li>• Doação completa: <span className="font-medium">100 pts</span></li>
            <li>• Doação urgente: <span className="font-medium">+50-150 pts</span></li>
            <li>• Participar de campanha: <span className="font-medium">25 pts</span></li>
            <li>• Doação em campanha: <span className="font-medium">+50 pts</span></li>
          </ul>
        </div>

        <Button asChild className="w-full" variant="outline">
          <Link to="/rewards" className="flex items-center gap-2">
            <Gift className="h-4 w-4" />
            Ver Recompensas Disponíveis
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
