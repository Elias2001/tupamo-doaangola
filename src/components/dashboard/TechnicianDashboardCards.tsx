import { CalendarClock, UserCheck, CheckCircle, AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useTodayBookingsStats } from "@/hooks/useTodayBookings";
import { useBloodStock } from "@/hooks/useBloodStock";

interface TechnicianDashboardCardsProps {
  organizationId: string | undefined;
}

export function TechnicianDashboardCards({ organizationId }: TechnicianDashboardCardsProps) {
  const { stats, isLoading: bookingsLoading } = useTodayBookingsStats(organizationId);
  // Pass organizationId to filter blood stock by organization
  const { data: stockData = [], isLoading: stockLoading } = useBloodStock(organizationId);

  // Count blood types with low stock (less than 2000ml)
  const lowStockTypes = stockData.filter(
    (item) => item.status === "available" && item.quantity_ml < 2000
  );
  const criticalStockCount = lowStockTypes.length;

  const isLoading = bookingsLoading || stockLoading;

  const cards = [
    {
      title: "Agendamentos Hoje",
      value: stats.total,
      description: `${stats.confirmed} aguardando`,
      icon: CalendarClock,
      iconBg: "bg-blue-500/10",
      iconColor: "text-blue-500",
    },
    {
      title: "Check-in Feito",
      value: stats.checkedIn,
      description: "Prontos para doar",
      icon: UserCheck,
      iconBg: "bg-amber-500/10",
      iconColor: "text-amber-500",
    },
    {
      title: "Doações Hoje",
      value: stats.completed,
      description: "Concluídas com sucesso",
      icon: CheckCircle,
      iconBg: "bg-green-500/10",
      iconColor: "text-green-500",
    },
    {
      title: "Alertas de Stock",
      value: criticalStockCount,
      description: criticalStockCount > 0 ? "Tipos com estoque baixo" : "Tudo OK",
      icon: AlertTriangle,
      iconBg: criticalStockCount > 0 ? "bg-destructive/10" : "bg-muted",
      iconColor: criticalStockCount > 0 ? "text-destructive" : "text-muted-foreground",
      borderClass: criticalStockCount > 0 ? "border-destructive" : "",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card 
          key={card.title} 
          className={`hover:shadow-md transition-shadow ${card.borderClass || ""}`}
        >
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">{card.title}</p>
                <p className="text-3xl font-bold mt-2">
                  {isLoading ? "-" : card.value}
                </p>
                <p className="text-xs text-muted-foreground mt-1">{card.description}</p>
              </div>
              <div className={`p-3 rounded-lg ${card.iconBg}`}>
                <card.icon className={`h-6 w-6 ${card.iconColor}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
