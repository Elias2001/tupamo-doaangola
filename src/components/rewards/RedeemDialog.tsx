import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Gift, AlertTriangle } from "lucide-react";
import type { Reward } from "@/hooks/useRewards";
import type { Partner } from "@/hooks/usePartners";

interface RedeemDialogProps {
  reward: (Reward & { partner: Partner }) | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  userPoints: number;
  isLoading?: boolean;
}

export function RedeemDialog({
  reward,
  open,
  onOpenChange,
  onConfirm,
  userPoints,
  isLoading,
}: RedeemDialogProps) {
  if (!reward) return null;

  const newBalance = userPoints - reward.points_cost;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-primary" />
            Confirmar Resgate
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4">
              <p>Tem a certeza que deseja resgatar esta recompensa?</p>

              <div className="bg-muted p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Recompensa:</span>
                  <span className="font-medium text-foreground">{reward.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Parceiro:</span>
                  <span className="font-medium text-foreground">{reward.partner.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Custo:</span>
                  <Badge variant="secondary">{reward.points_cost.toLocaleString()} pts</Badge>
                </div>
                <div className="border-t pt-2 mt-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Saldo actual:</span>
                    <span className="font-medium text-foreground">{userPoints.toLocaleString()} pts</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Novo saldo:</span>
                    <span className="font-bold text-primary">{newBalance.toLocaleString()} pts</span>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 text-sm text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg">
                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>
                  Após o resgate, receberá um código único válido por 30 dias.
                  Esta acção não pode ser revertida.
                </p>
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={isLoading}>
            {isLoading ? "A processar..." : "Confirmar Resgate"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
