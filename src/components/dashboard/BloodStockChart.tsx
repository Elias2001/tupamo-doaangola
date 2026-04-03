import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Droplet } from "lucide-react";

interface BloodStockData {
  blood_type: string;
  total_ml: number;
  available_ml: number;
  expiring_soon: number;
}

interface BloodStockChartProps {
  data: BloodStockData[];
  loading?: boolean;
}

export function BloodStockChart({ data, loading }: BloodStockChartProps) {
  const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  
  const getStockData = (type: string) => {
    return data.find(d => d.blood_type === type) || { 
      blood_type: type, 
      total_ml: 0, 
      available_ml: 0,
      expiring_soon: 0 
    };
  };

  const getStockLevel = (ml: number) => {
    if (ml >= 5000) return { color: "bg-green-500", label: "Bom", textColor: "text-green-500" };
    if (ml >= 2000) return { color: "bg-yellow-500", label: "Médio", textColor: "text-yellow-500" };
    return { color: "bg-red-500", label: "Crítico", textColor: "text-red-500" };
  };

  const maxStock = Math.max(...data.map(d => d.available_ml), 10000);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-bold">Estoque por Tipo Sanguíneo</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl font-bold">Estoque por Tipo Sanguíneo</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {bloodTypes.map((type) => {
            const stockData = getStockData(type);
            const level = getStockLevel(stockData.available_ml);
            const percentage = (stockData.available_ml / maxStock) * 100;

            return (
              <div key={type} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Droplet className={`h-5 w-5 ${level.textColor}`} />
                    <span className="font-semibold text-sm w-12">{type}</span>
                    <Badge variant={level.label === "Bom" ? "default" : level.label === "Médio" ? "secondary" : "destructive"} className="text-xs">
                      {level.label}
                    </Badge>
                  </div>
                  <div className="text-right">
                    <span className="font-bold">{stockData.available_ml}ml</span>
                    {stockData.expiring_soon > 0 && (
                      <span className="text-xs text-orange-500 ml-2">
                        ({stockData.expiring_soon} expirando)
                      </span>
                    )}
                  </div>
                </div>
                <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full ${level.color} transition-all duration-500`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-6 pt-4 border-t flex items-center justify-between text-sm">
          <div className="flex gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-muted-foreground">Bom (≥5L)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <span className="text-muted-foreground">Médio (2-5L)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span className="text-muted-foreground">Crítico (&lt;2L)</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
