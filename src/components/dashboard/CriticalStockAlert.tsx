import { AlertTriangle, Droplet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useBloodStock } from "@/hooks/useBloodStock";

interface BloodTypeStock {
  blood_type: string;
  total_ml: number;
}

export function CriticalStockAlert() {
  const navigate = useNavigate();
  const { data: stockData = [], isLoading } = useBloodStock();

  // Group by blood type and sum quantities
  const stockByType = stockData
    .filter((item) => item.status === "available")
    .reduce<Record<string, number>>((acc, item) => {
      acc[item.blood_type] = (acc[item.blood_type] || 0) + item.quantity_ml;
      return acc;
    }, {});

  // Find blood types with low stock (less than 2000ml)
  const lowStockTypes: BloodTypeStock[] = Object.entries(stockByType)
    .filter(([_, total]) => total < 2000)
    .map(([blood_type, total_ml]) => ({ blood_type, total_ml }))
    .sort((a, b) => a.total_ml - b.total_ml);

  if (isLoading || lowStockTypes.length === 0) {
    return null;
  }

  return (
    <Card className="border-destructive/50 bg-destructive/5">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-5 w-5" />
          Alerta de Stock Baixo
        </CardTitle>
        <Button variant="outline" size="sm" onClick={() => navigate("/stock")}>
          Ver Stock Completo
        </Button>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-3">
          {lowStockTypes.map(({ blood_type, total_ml }) => (
            <div
              key={blood_type}
              className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-background p-3"
            >
              <Badge variant="outline" className="font-mono text-base">
                <Droplet className="h-3 w-3 mr-1 text-destructive" />
                {blood_type}
              </Badge>
              <div className="text-sm">
                <span className="font-semibold text-destructive">{total_ml}ml</span>
                <span className="text-muted-foreground"> disponíveis</span>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Tipos sanguíneos com menos de 2000ml em estoque precisam de reposição.
        </p>
      </CardContent>
    </Card>
  );
}
