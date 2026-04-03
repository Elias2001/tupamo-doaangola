import { Package, AlertTriangle, Clock, TrendingDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StockSummaryCardsProps {
  totalStockMl: number;
  lowStockCount: number;
  expiringCount: number;
  expiredCount: number;
  typesAvailable: number;
  totalTypes: number;
}

export function StockSummaryCards({
  totalStockMl,
  lowStockCount,
  expiringCount,
  expiredCount,
  typesAvailable,
  totalTypes,
}: StockSummaryCardsProps) {
  return (
    <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Estoque Total</CardTitle>
          <Package className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{(totalStockMl / 1000).toFixed(1)}L</div>
          <p className="text-xs text-muted-foreground">{totalStockMl}ml • {typesAvailable}/{totalTypes} tipos</p>
        </CardContent>
      </Card>

      <Card className={lowStockCount > 0 ? "border-yellow-500" : ""}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Estoque Baixo</CardTitle>
          <AlertTriangle className={`h-4 w-4 ${lowStockCount > 0 ? "text-yellow-500" : "text-muted-foreground"}`} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{lowStockCount}</div>
          <p className="text-xs text-muted-foreground">Tipos abaixo do mínimo</p>
        </CardContent>
      </Card>

      <Card className={expiringCount > 0 ? "border-orange-500" : ""}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Expirando em 7d</CardTitle>
          <Clock className={`h-4 w-4 ${expiringCount > 0 ? "text-orange-500" : "text-muted-foreground"}`} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{expiringCount}</div>
          <p className="text-xs text-muted-foreground">Bolsas próximas do vencimento</p>
        </CardContent>
      </Card>

      <Card className={expiredCount > 0 ? "border-destructive" : ""}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Expirados</CardTitle>
          <TrendingDown className={`h-4 w-4 ${expiredCount > 0 ? "text-destructive" : "text-muted-foreground"}`} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{expiredCount}</div>
          <p className="text-xs text-muted-foreground">Bolsas vencidas não utilizadas</p>
        </CardContent>
      </Card>
    </div>
  );
}
