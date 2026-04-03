import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Gift, Percent, Tag, Ticket, Star } from "lucide-react";
import type { Reward } from "@/hooks/useRewards";
import type { Partner } from "@/hooks/usePartners";
import { rewardTypeLabels } from "@/hooks/useRewards";
import { partnerCategoryLabels } from "@/hooks/usePartners";
import { cn } from "@/lib/utils";

interface RewardCardProps {
  reward: Reward & { partner: Partner };
  userPoints: number;
  userLevel: string;
  onRedeem: (reward: Reward) => void;
  isRedeeming?: boolean;
}

const rewardTypeIcons = {
  discount: Percent,
  free_item: Gift,
  voucher: Ticket,
  experience: Star,
};

const levelOrder = ["Bronze", "Prata", "Ouro", "Diamante"];

function canAccessLevel(userLevel: string, requiredLevel: string): boolean {
  const userIndex = levelOrder.indexOf(userLevel);
  const requiredIndex = levelOrder.indexOf(requiredLevel);
  return userIndex >= requiredIndex;
}

export function RewardCard({ reward, userPoints, userLevel, onRedeem, isRedeeming }: RewardCardProps) {
  const Icon = rewardTypeIcons[reward.reward_type] || Gift;
  const canAfford = userPoints >= reward.points_cost;
  const meetsLevel = canAccessLevel(userLevel, reward.min_donor_level);
  const isAvailable = reward.quantity_available === null || 
    (reward.quantity_redeemed < reward.quantity_available);
  const canRedeem = canAfford && meetsLevel && isAvailable;

  const remainingQuantity = reward.quantity_available !== null 
    ? reward.quantity_available - reward.quantity_redeemed 
    : null;

  return (
    <Card className={cn(
      "flex flex-col transition-all hover:shadow-lg",
      !canRedeem && "opacity-60"
    )}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold line-clamp-1">{reward.title}</h3>
              <p className="text-xs text-muted-foreground">{reward.partner.name}</p>
            </div>
          </div>
          <Badge variant="outline" className="shrink-0">
            {partnerCategoryLabels[reward.partner.category]}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        <p className="text-sm text-muted-foreground line-clamp-2">
          {reward.description}
        </p>

        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">
            {rewardTypeLabels[reward.reward_type]}
          </Badge>
          {reward.discount_percentage && (
            <Badge variant="secondary">
              {reward.discount_percentage}% OFF
            </Badge>
          )}
          {reward.min_donor_level !== "Bronze" && (
            <Badge 
              variant={meetsLevel ? "default" : "destructive"}
              className="text-xs"
            >
              Nível {reward.min_donor_level}+
            </Badge>
          )}
        </div>

        {remainingQuantity !== null && remainingQuantity <= 10 && (
          <p className="text-xs text-orange-600 dark:text-orange-400">
            ⚠️ Apenas {remainingQuantity} disponíveis
          </p>
        )}

        {reward.valid_until && (
          <p className="text-xs text-muted-foreground">
            Válido até: {new Date(reward.valid_until).toLocaleDateString("pt-AO")}
          </p>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-between pt-4 border-t">
        <div className="flex items-center gap-1">
          <Tag className="h-4 w-4 text-primary" />
          <span className={cn(
            "font-bold",
            canAfford ? "text-primary" : "text-destructive"
          )}>
            {reward.points_cost.toLocaleString()} pts
          </span>
        </div>
        <Button
          size="sm"
          disabled={!canRedeem || isRedeeming}
          onClick={() => onRedeem(reward)}
        >
          {isRedeeming ? "A resgatar..." : "Resgatar"}
        </Button>
      </CardFooter>
    </Card>
  );
}
