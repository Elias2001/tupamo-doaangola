import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { StockMovement } from "@/hooks/useStockMovements";

interface BloodStockItem {
  id: string;
  blood_type: string;
  quantity_ml: number;
  status: string;
  expiry_date: string;
}

interface StockStatisticsCardsProps {
  stockItems: BloodStockItem[];
  movements: StockMovement[];
  getThreshold: (bt: string) => number;
}

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function StockStatisticsCards({ stockItems, movements, getThreshold }: StockStatisticsCardsProps) {
  // Waste rate: expired / (expired + used) bolsas
  const expiredTotal = stockItems.filter(i => i.status === "expired").length;
  const usedTotal = stockItems.filter(i => i.status === "used").length;
  const wasteRate = expiredTotal + usedTotal > 0 
    ? ((expiredTotal / (expiredTotal + usedTotal)) * 100).toFixed(1) 
    : "0.0";

  // Consumption rate from movements (exits in last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentExits = movements.filter(
    m => m.movement_type === "exit" && new Date(m.created_at) >= thirtyDaysAgo
  );
  const totalConsumedMl = recentExits.reduce((s, m) => s + m.quantity_ml, 0);
  const dailyConsumption = totalConsumedMl / 30;

  // Rupture forecast per blood type
  const forecasts = BLOOD_TYPES.map(bt => {
    const available = stockItems
      .filter(i => i.blood_type === bt && i.status === "available")
      .reduce((s, i) => s + i.quantity_ml, 0);
    const btExits = recentExits.filter(m => m.blood_type === bt);
    const btDaily = btExits.reduce((s, m) => s + m.quantity_ml, 0) / 30;
    const daysLeft = btDaily > 0 ? Math.round(available / btDaily) : available > 0 ? 999 : 0;
    const threshold = getThreshold(bt);
    return { bt, available, btDaily, daysLeft, threshold, isCritical: available < threshold };
  });

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Taxa de Desperdício</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{wasteRate}%</div>
          <p className="text-xs text-muted-foreground">{expiredTotal} expiradas / {expiredTotal + usedTotal} finalizadas</p>
          <Progress value={parseFloat(wasteRate)} className="mt-2 h-2" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Consumo Médio (30d)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{(totalConsumedMl / 1000).toFixed(1)}L</div>
          <p className="text-xs text-muted-foreground">≈ {Math.round(dailyConsumption)}ml/dia</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Previsão de Ruptura</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {forecasts
              .filter(f => f.available > 0)
              .sort((a, b) => a.daysLeft - b.daysLeft)
              .slice(0, 4)
              .map(f => (
                <div key={f.bt} className="flex items-center justify-between text-sm">
                  <span className="font-mono">{f.bt}</span>
                  <span className={f.daysLeft <= 7 ? "text-destructive font-semibold" : f.daysLeft <= 14 ? "text-orange-500" : "text-muted-foreground"}>
                    {f.daysLeft >= 999 ? "Sem consumo" : `~${f.daysLeft}d`}
                  </span>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
