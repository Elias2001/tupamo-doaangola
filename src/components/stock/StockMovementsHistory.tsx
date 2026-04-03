import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowDownCircle, ArrowUpCircle, ArrowRightLeft, Clock, AlertTriangle, Settings2 } from "lucide-react";
import { StockMovement } from "@/hooks/useStockMovements";

const MOVEMENT_CONFIG: Record<string, { label: string; icon: any; color: string }> = {
  entry: { label: "Entrada", icon: ArrowDownCircle, color: "text-green-500" },
  exit: { label: "Saída", icon: ArrowUpCircle, color: "text-red-500" },
  reserve: { label: "Reserva", icon: Clock, color: "text-blue-500" },
  expire: { label: "Expirado", icon: AlertTriangle, color: "text-orange-500" },
  transfer: { label: "Transferência", icon: ArrowRightLeft, color: "text-purple-500" },
  adjust: { label: "Ajuste", icon: Settings2, color: "text-muted-foreground" },
};

interface StockMovementsHistoryProps {
  movements: StockMovement[];
  isLoading: boolean;
}

export function StockMovementsHistory({ movements, isLoading }: StockMovementsHistoryProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader><CardTitle>Histórico de Movimentações</CardTitle></CardHeader>
        <CardContent><div className="text-muted-foreground text-center py-8">Carregando...</div></CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Histórico de Movimentações</CardTitle>
      </CardHeader>
      <CardContent>
        {movements.length === 0 ? (
          <div className="text-muted-foreground text-center py-8">Nenhuma movimentação registrada</div>
        ) : (
          <ScrollArea className="h-[400px]">
            <div className="space-y-3">
              {movements.map((m) => {
                const config = MOVEMENT_CONFIG[m.movement_type] || MOVEMENT_CONFIG.adjust;
                const Icon = config.icon;
                return (
                  <div key={m.id} className="flex items-start gap-3 p-3 border rounded-lg">
                    <Icon className={`h-5 w-5 mt-0.5 shrink-0 ${config.color}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="font-mono text-xs">{m.blood_type}</Badge>
                        <Badge variant="secondary" className="text-xs">{config.label}</Badge>
                        <span className="text-sm font-medium">{m.quantity_ml}ml</span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                        {m.location && <div>📍 {m.location}</div>}
                        {m.donor_name && <div>🩸 Doador: {m.donor_name}</div>}
                        {m.performer_name && <div>👤 Por: {m.performer_name}</div>}
                        {m.notes && <div>📝 {m.notes}</div>}
                        {m.previous_status && m.new_status && (
                          <div>Status: {m.previous_status} → {m.new_status}</div>
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground shrink-0">
                      {new Date(m.created_at).toLocaleDateString("pt-AO", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
