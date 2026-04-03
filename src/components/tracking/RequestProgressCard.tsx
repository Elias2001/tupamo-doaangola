import { Progress } from "@/components/ui/progress";
import { Users, Droplet } from "lucide-react";

interface RequestProgressCardProps {
  confirmedCount: number;
  donatedCount: number;
  quantityNeeded: number;
}

export function RequestProgressCard({
  confirmedCount,
  donatedCount,
  quantityNeeded,
}: RequestProgressCardProps) {
  const volumePerDonation = 450;
  const volumeDonated = donatedCount * volumePerDonation;
  const donorsNeeded = Math.ceil(quantityNeeded / volumePerDonation);
  const progressPercentage = Math.min((donatedCount / donorsNeeded) * 100, 100);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-primary" />
          <span className="font-medium">Progresso de Doações</span>
        </div>
        <span className="text-sm text-muted-foreground">
          {donatedCount} de {donorsNeeded} doações
        </span>
      </div>

      <Progress value={progressPercentage} className="h-3" />

      <div className="grid grid-cols-2 gap-4 text-center">
        <div className="rounded-lg bg-muted/50 p-3">
          <div className="flex items-center justify-center gap-1 text-2xl font-bold text-primary">
            <Users className="h-5 w-5" />
            {confirmedCount}
          </div>
          <p className="text-xs text-muted-foreground">Doadores Confirmados</p>
        </div>
        <div className="rounded-lg bg-muted/50 p-3">
          <div className="flex items-center justify-center gap-1 text-2xl font-bold text-primary">
            <Droplet className="h-5 w-5" />
            {volumeDonated}ml
          </div>
          <p className="text-xs text-muted-foreground">de {quantityNeeded}ml</p>
        </div>
      </div>
    </div>
  );
}
