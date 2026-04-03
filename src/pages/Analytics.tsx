import { useState, useEffect } from "react";
import { useRoles } from "@/hooks/useRoles";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { ScrollableTabsList, ScrollableTabsTrigger } from "@/components/ui/scrollable-tabs";
import { 
  BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bell, TrendingUp, Users, Droplets, Target, AlertTriangle, Download, Calendar, Building2 } from "lucide-react";
import { toast } from "sonner";
import { NotificationMetricsCard } from "@/components/dashboard/NotificationMetricsCard";
import { NotificationReachCard } from "@/components/dashboard/NotificationReachCard";
import { BloodTypeConversionCard } from "@/components/dashboard/BloodTypeConversionCard";
import { UrgentRequestsMap } from "@/components/analytics/UrgentRequestsMap";
import { Badge } from "@/components/ui/badge";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";

const BLOOD_TYPE_COLORS: Record<string, string> = {
  "A+": "#ef4444", "A-": "#dc2626",
  "B+": "#3b82f6", "B-": "#2563eb",
  "AB+": "#8b5cf6", "AB-": "#7c3aed",
  "O+": "#10b981", "O-": "#059669",
};

const URGENCY_COLORS: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#22c55e",
};

const URGENCY_LABELS: Record<string, string> = {
  critical: "Crítico",
  high: "Alta",
  medium: "Média",
  low: "Baixa",
};

interface BloodTypeDemand {
  type: string;
  count: number;
  urgentCount: number;
  avgResponseTime?: number;
}

interface NotificationStats {
  totalSent: number;
  urgentNotifications: number;
  normalNotifications: number;
  weeklyTrend: { day: string; count: number }[];
}

interface RequestAnalytics {
  totalRequests: number;
  pendingRequests: number;
  completedRequests: number;
  avgFulfillmentTime: number;
  byHospital: { hospital: string; count: number }[];
}

interface NotificationReachStats {
  totalEligibleDonors: number;
  donorsNotified: number;
  donorsTooFar: number;
  donorsEmailDisabled: number;
  donorsUrgencyFiltered: number;
  avgDistanceKm: number | null;
  minDistanceKm: number | null;
  maxDistanceKm: number | null;
  recentStats: {
    hospital_name: string;
    blood_type: string;
    urgency: string;
    donors_notified: number;
    total_eligible_donors: number;
    created_at: string;
  }[];
}

export default function Analytics() {
  const { canManage, isAdmin, loading: rolesLoading } = useRoles();
  const { userOrganization, isLoading: orgLoading } = useUserOrganization();
  const [activeTab, setActiveTab] = useState("operational");
  const [timeRange, setTimeRange] = useState("30");
  const [selectedHospital, setSelectedHospital] = useState<string>("all");
  const [availableHospitals, setAvailableHospitals] = useState<string[]>([]);
  const [bloodTypeDemand, setBloodTypeDemand] = useState<BloodTypeDemand[]>([]);
  const [notificationStats, setNotificationStats] = useState<NotificationStats>({
    totalSent: 0,
    urgentNotifications: 0,
    normalNotifications: 0,
    weeklyTrend: [],
  });
  const [requestAnalytics, setRequestAnalytics] = useState<RequestAnalytics>({
    totalRequests: 0,
    pendingRequests: 0,
    completedRequests: 0,
    avgFulfillmentTime: 0,
    byHospital: [],
  });
  const [urgencyDistribution, setUrgencyDistribution] = useState<{ name: string; value: number }[]>([]);
  const [notificationReachStats, setNotificationReachStats] = useState<NotificationReachStats>({
    totalEligibleDonors: 0,
    donorsNotified: 0,
    donorsTooFar: 0,
    donorsEmailDisabled: 0,
    donorsUrgencyFiltered: 0,
    avgDistanceKm: null,
    minDistanceKm: null,
    maxDistanceKm: null,
    recentStats: [],
  });
  const [loading, setLoading] = useState(true);

  // Trends tab state
  const [donationTrends, setDonationTrends] = useState<any[]>([]);
  const [bloodTypeDistribution, setBloodTypeDistribution] = useState<any[]>([]);
  const [monthlyGrowth, setMonthlyGrowth] = useState<any[]>([]);

  // Organization ID for filtering (null for admins = all orgs)
  const orgId = isAdmin ? null : userOrganization?.organization_id;

  useEffect(() => {
    if (!orgLoading && !rolesLoading) {
      fetchAnalyticsData();
    }
  }, [timeRange, selectedHospital, activeTab, orgLoading, rolesLoading, orgId]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const daysAgo = parseInt(timeRange);
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - daysAgo);

      // Fetch all hospital requests first - filtered by organization for non-admins
      let requestsQuery = supabase
        .from("hospital_requests")
        .select("*")
        .gte("created_at", startDate.toISOString());

      if (orgId) {
        requestsQuery = requestsQuery.eq("organization_id", orgId);
      }

      const { data: allRequests } = await requestsQuery;

      // Extract unique hospitals for the filter
      const hospitals = [...new Set(allRequests?.map(r => r.hospital_name) || [])].sort();
      setAvailableHospitals(hospitals);

      // Filter requests by selected hospital
      const requests = selectedHospital === "all" 
        ? allRequests 
        : allRequests?.filter(r => r.hospital_name === selectedHospital);
      // Fetch notifications for stats
      const { data: notifications } = await supabase
        .from("notifications")
        .select("*")
        .gte("created_at", startDate.toISOString());

      // Process blood type demand
      const bloodTypeMap: Record<string, { count: number; urgentCount: number }> = {};
      requests?.forEach((request) => {
        const type = request.blood_type;
        if (!bloodTypeMap[type]) {
          bloodTypeMap[type] = { count: 0, urgentCount: 0 };
        }
        bloodTypeMap[type].count += 1;
        if (request.urgency === "critical" || request.urgency === "high") {
          bloodTypeMap[type].urgentCount += 1;
        }
      });

      const demandData = Object.entries(bloodTypeMap)
        .map(([type, data]) => ({
          type,
          count: data.count,
          urgentCount: data.urgentCount,
        }))
        .sort((a, b) => b.count - a.count);

      setBloodTypeDemand(demandData);

      // Process notification stats
      const urgentTypes = ["urgent", "critical", "request", "low_stock"];
      const urgentCount = notifications?.filter((n) => 
        urgentTypes.some((t) => n.type.includes(t))
      ).length || 0;

      // Weekly trend
      const weeklyMap: Record<string, number> = {};
      const days = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dayName = days[date.getDay()];
        weeklyMap[dayName] = 0;
      }

      notifications?.forEach((n) => {
        const date = new Date(n.created_at);
        const dayName = days[date.getDay()];
        if (weeklyMap[dayName] !== undefined) {
          weeklyMap[dayName] += 1;
        }
      });

      setNotificationStats({
        totalSent: notifications?.length || 0,
        urgentNotifications: urgentCount,
        normalNotifications: (notifications?.length || 0) - urgentCount,
        weeklyTrend: Object.entries(weeklyMap).map(([day, count]) => ({ day, count })),
      });

      // Process request analytics
      const pendingCount = requests?.filter((r) => 
        ["pending", "in_progress", "approved"].includes(r.status)
      ).length || 0;
      
      const completedCount = requests?.filter((r) => 
        ["completed", "delivered"].includes(r.status)
      ).length || 0;

      // Group by hospital
      const hospitalMap: Record<string, number> = {};
      requests?.forEach((r) => {
        hospitalMap[r.hospital_name] = (hospitalMap[r.hospital_name] || 0) + 1;
      });

      const byHospital = Object.entries(hospitalMap)
        .map(([hospital, count]) => ({ hospital, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      setRequestAnalytics({
        totalRequests: requests?.length || 0,
        pendingRequests: pendingCount,
        completedRequests: completedCount,
        avgFulfillmentTime: 24,
        byHospital,
      });

      // Urgency distribution
      const urgencyMap: Record<string, number> = {};
      requests?.forEach((r) => {
        urgencyMap[r.urgency] = (urgencyMap[r.urgency] || 0) + 1;
      });

      setUrgencyDistribution(
        Object.entries(urgencyMap).map(([name, value]) => ({ 
          name: URGENCY_LABELS[name] || name, 
          value,
          originalName: name 
        }))
      );

      // Fetch notification reach stats
      const { data: reachStats } = await supabase
        .from("notification_reach_stats")
        .select("*")
        .gte("created_at", startDate.toISOString())
        .order("created_at", { ascending: false });

      if (reachStats && reachStats.length > 0) {
        const totals = reachStats.reduce(
          (acc, stat) => ({
            totalEligibleDonors: acc.totalEligibleDonors + stat.total_eligible_donors,
            donorsNotified: acc.donorsNotified + stat.donors_notified,
            donorsTooFar: acc.donorsTooFar + stat.donors_too_far,
            donorsEmailDisabled: acc.donorsEmailDisabled + stat.donors_email_disabled,
            donorsUrgencyFiltered: acc.donorsUrgencyFiltered + stat.donors_urgency_filtered,
          }),
          {
            totalEligibleDonors: 0,
            donorsNotified: 0,
            donorsTooFar: 0,
            donorsEmailDisabled: 0,
            donorsUrgencyFiltered: 0,
          }
        );

        const distanceStats = reachStats.filter(s => s.avg_distance_km !== null);
        const avgDistanceKm = distanceStats.length > 0
          ? distanceStats.reduce((sum, s) => sum + Number(s.avg_distance_km), 0) / distanceStats.length
          : null;
        const minDistanceKm = distanceStats.length > 0
          ? Math.min(...distanceStats.map(s => Number(s.min_distance_km)).filter(v => v !== null))
          : null;
        const maxDistanceKm = distanceStats.length > 0
          ? Math.max(...distanceStats.map(s => Number(s.max_distance_km)).filter(v => v !== null))
          : null;

        setNotificationReachStats({
          ...totals,
          avgDistanceKm,
          minDistanceKm: minDistanceKm === Infinity ? null : minDistanceKm,
          maxDistanceKm: maxDistanceKm === -Infinity ? null : maxDistanceKm,
          recentStats: reachStats.slice(0, 10).map(s => ({
            hospital_name: s.hospital_name,
            blood_type: s.blood_type,
            urgency: s.urgency,
            donors_notified: s.donors_notified,
            total_eligible_donors: s.total_eligible_donors,
            created_at: s.created_at,
          })),
        });
      } else {
        setNotificationReachStats({
          totalEligibleDonors: 0,
          donorsNotified: 0,
          donorsTooFar: 0,
          donorsEmailDisabled: 0,
          donorsUrgencyFiltered: 0,
          avgDistanceKm: null,
          minDistanceKm: null,
          maxDistanceKm: null,
          recentStats: [],
        });
      }

      // Fetch trends data for "Tendências" tab
      if (activeTab === "trends") {
        await fetchTrendsData(startDate);
      }

    } catch (error) {
      console.error("Error fetching analytics data:", error);
      toast.error("Erro ao carregar dados de analytics");
    } finally {
      setLoading(false);
    }
  };

  const fetchTrendsData = async (startDate: Date) => {
    try {
      // Fetch donations data
      const { data: donations } = await supabase
        .from("donations")
        .select("*, donors(blood_type)")
        .gte("scheduled_date", startDate.toISOString());

      // Process donation trends (by day)
      const trendMap: Record<string, number> = {};
      donations?.forEach((donation) => {
        const date = new Date(donation.scheduled_date).toLocaleDateString("pt-AO");
        trendMap[date] = (trendMap[date] || 0) + 1;
      });
      
      setDonationTrends(
        Object.entries(trendMap).map(([date, count]) => ({ date, count }))
      );

      // Blood type distribution
      const typeMap: Record<string, number> = {};
      donations?.forEach((donation: any) => {
        const type = donation.donors?.blood_type;
        if (type) typeMap[type] = (typeMap[type] || 0) + 1;
      });
      
      setBloodTypeDistribution(
        Object.entries(typeMap).map(([name, value]) => ({ name, value }))
      );

      // Monthly growth (last 6 months)
      const growthData = [];
      for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
        const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

        const { count: donorCount } = await supabase
          .from("donors")
          .select("*", { count: "exact", head: true })
          .gte("created_at", monthStart.toISOString())
          .lte("created_at", monthEnd.toISOString());

        const { count: donationCount } = await supabase
          .from("donations")
          .select("*", { count: "exact", head: true })
          .gte("scheduled_date", monthStart.toISOString())
          .lte("scheduled_date", monthEnd.toISOString());

        growthData.push({
          month: date.toLocaleDateString("pt-AO", { month: "short" }),
          donors: donorCount || 0,
          donations: donationCount || 0,
        });
      }
      
      setMonthlyGrowth(growthData);
    } catch (error) {
      console.error("Error fetching trends data:", error);
    }
  };

  const exportCSV = () => {
    const lines = [
      "Relatório Analytics DoaAngola",
      `Período: Últimos ${timeRange} dias`,
      `Gerado em: ${new Date().toLocaleString("pt-AO")}`,
      "",
      "=== RESUMO ===",
      `Notificações Enviadas,${notificationStats.totalSent}`,
      `Notificações Urgentes,${notificationStats.urgentNotifications}`,
      `Notificações Normais,${notificationStats.normalNotifications}`,
      `Pedidos Ativos,${requestAnalytics.pendingRequests}`,
      `Pedidos Concluídos,${requestAnalytics.completedRequests}`,
      "",
      "=== TIPOS SANGUÍNEOS MAIS DEMANDADOS ===",
      "Tipo,Pedidos,Urgentes",
      ...bloodTypeDemand.map(d => `${d.type},${d.count},${d.urgentCount}`),
      "",
      "=== HOSPITAIS COM MAIS PEDIDOS ===",
      "Hospital,Pedidos",
      ...requestAnalytics.byHospital.map(h => `${h.hospital},${h.count}`),
      "",
      "=== DISTRIBUIÇÃO POR URGÊNCIA ===",
      "Urgência,Quantidade",
      ...urgencyDistribution.map(u => `${u.name},${u.value}`),
    ];

    if (donationTrends.length > 0) {
      lines.push(
        "",
        "=== TENDÊNCIAS DE DOAÇÕES ===",
        "Data,Quantidade",
        ...donationTrends.map(d => `${d.date},${d.count}`)
      );
    }

    const csvContent = "data:text/csv;charset=utf-8," + lines.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `analytics_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Relatório CSV exportado com sucesso!");
  };

  const exportPDF = async () => {
    try {
      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;
      
      const doc = new jsPDF();
      
      doc.setFontSize(20);
      doc.setTextColor(220, 38, 38);
      doc.text("Analytics DoaAngola", 14, 20);
      
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Período: Últimos ${timeRange} dias`, 14, 28);
      doc.text(`Gerado em: ${new Date().toLocaleString("pt-AO")}`, 14, 34);
      
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text("Resumo de Métricas", 14, 48);
      
      autoTable(doc, {
        startY: 52,
        head: [["Métrica", "Valor"]],
        body: [
          ["Notificações Enviadas", notificationStats.totalSent.toString()],
          ["Notificações Urgentes", notificationStats.urgentNotifications.toString()],
          ["Notificações Normais", notificationStats.normalNotifications.toString()],
          ["Pedidos Ativos", requestAnalytics.pendingRequests.toString()],
          ["Pedidos Concluídos", requestAnalytics.completedRequests.toString()],
          ["Total de Pedidos", requestAnalytics.totalRequests.toString()],
        ],
        theme: "striped",
        headStyles: { fillColor: [220, 38, 38] },
      });
      
      let finalY = (doc as any).lastAutoTable.finalY || 52;
      doc.setFontSize(14);
      doc.text("Tipos Sanguíneos Mais Demandados", 14, finalY + 12);
      
      autoTable(doc, {
        startY: finalY + 16,
        head: [["Tipo Sanguíneo", "Total de Pedidos", "Pedidos Urgentes"]],
        body: bloodTypeDemand.map(d => [d.type, d.count.toString(), d.urgentCount.toString()]),
        theme: "striped",
        headStyles: { fillColor: [220, 38, 38] },
      });
      
      finalY = (doc as any).lastAutoTable.finalY || 100;
      if (finalY > 240) {
        doc.addPage();
        finalY = 20;
      }
      
      doc.setFontSize(14);
      doc.text("Hospitais com Mais Pedidos", 14, finalY + 12);
      
      autoTable(doc, {
        startY: finalY + 16,
        head: [["Hospital", "Quantidade de Pedidos"]],
        body: requestAnalytics.byHospital.map(h => [h.hospital, h.count.toString()]),
        theme: "striped",
        headStyles: { fillColor: [220, 38, 38] },
      });
      
      finalY = (doc as any).lastAutoTable.finalY || 150;
      if (finalY > 240) {
        doc.addPage();
        finalY = 20;
      }
      
      doc.setFontSize(14);
      doc.text("Distribuição por Urgência", 14, finalY + 12);
      
      autoTable(doc, {
        startY: finalY + 16,
        head: [["Nível de Urgência", "Quantidade"]],
        body: urgencyDistribution.map(u => [u.name, u.value.toString()]),
        theme: "striped",
        headStyles: { fillColor: [220, 38, 38] },
      });
      
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(
          `DoaAngola - Página ${i} de ${pageCount}`,
          doc.internal.pageSize.getWidth() / 2,
          doc.internal.pageSize.getHeight() - 10,
          { align: "center" }
        );
      }
      
      doc.save(`analytics_${Date.now()}.pdf`);
      toast.success("Relatório PDF exportado com sucesso!");
    } catch (error) {
      console.error("Error exporting PDF:", error);
      toast.error("Erro ao exportar PDF");
    }
  };

  if (loading || rolesLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Carregando analytics...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (!canManage) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Sem permissão para acessar esta página</div>
        </div>
      </DashboardLayout>
    );
  }

  const maxDemand = bloodTypeDemand.length > 0 ? bloodTypeDemand[0].count : 1;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:justify-between md:items-center">
          <div>
            <h1 className="text-3xl font-bold">Analytics</h1>
            <p className="text-muted-foreground">
              Métricas operacionais, tendências e relatórios
              {selectedHospital !== "all" && (
                <span className="ml-2 text-primary font-medium">
                  • Filtrando: {selectedHospital}
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Select value={timeRange} onValueChange={setTimeRange}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Últimos 7 dias</SelectItem>
                <SelectItem value="30">Últimos 30 dias</SelectItem>
                <SelectItem value="90">Últimos 90 dias</SelectItem>
                <SelectItem value="365">Último ano</SelectItem>
              </SelectContent>
            </Select>
            <Select value={selectedHospital} onValueChange={setSelectedHospital}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filtrar hospital" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os hospitais</SelectItem>
                {availableHospitals.map((hospital) => (
                  <SelectItem key={hospital} value={hospital}>
                    {hospital}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Button onClick={exportCSV} variant="outline" size="sm" className="flex-1 sm:flex-none">
                <Download className="h-4 w-4 mr-2" />
                CSV
              </Button>
              <Button onClick={exportPDF} size="sm" className="flex-1 sm:flex-none">
                <Download className="h-4 w-4 mr-2" />
                PDF
              </Button>
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <ScrollableTabsList>
            <ScrollableTabsTrigger value="operational" className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Operacional
            </ScrollableTabsTrigger>
            <ScrollableTabsTrigger value="trends" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Tendências
            </ScrollableTabsTrigger>
          </ScrollableTabsList>

          <TabsContent value="operational" className="mt-6 space-y-6">
            {/* Notification Metrics */}
            <NotificationMetricsCard metrics={{
              totalSentThisWeek: notificationStats.totalSent,
              urgentNotifications: notificationStats.urgentNotifications,
              normalNotifications: notificationStats.normalNotifications,
              bloodTypeDemand: bloodTypeDemand.map(d => ({ type: d.type, count: d.count })),
            }} />

            {/* Notification Reach Stats */}
            <div className="grid gap-6 lg:grid-cols-2">
              <NotificationReachCard stats={notificationReachStats} />
              <BloodTypeConversionCard />
            </div>

            {/* Blood Type Demand */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Droplets className="h-5 w-5 text-primary" />
                  Tipos Sanguíneos Mais Demandados
                </CardTitle>
              </CardHeader>
              <CardContent>
                {bloodTypeDemand.length > 0 ? (
                  <div className="space-y-3">
                    {bloodTypeDemand.map((item) => (
                      <div key={item.type} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <span 
                              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                              style={{ backgroundColor: BLOOD_TYPE_COLORS[item.type] }}
                            >
                              {item.type}
                            </span>
                            <span className="font-medium">{item.count} pedidos</span>
                          </div>
                          {item.urgentCount > 0 && (
                            <Badge variant="destructive" className="text-xs">
                              {item.urgentCount} urgentes
                            </Badge>
                          )}
                        </div>
                        <Progress 
                          value={(item.count / maxDemand) * 100} 
                          className="h-2"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">
                    Nenhum dado de demanda disponível
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Hospitals and Urgency Charts */}
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Top 5 Hospitais</CardTitle>
                </CardHeader>
                <CardContent>
                  {requestAnalytics.byHospital.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={requestAnalytics.byHospital} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis dataKey="hospital" type="category" width={120} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="hsl(var(--primary))" name="Pedidos" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">Sem dados</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Distribuição por Urgência</CardTitle>
                </CardHeader>
                <CardContent>
                  {urgencyDistribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={urgencyDistribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {urgencyDistribution.map((entry: any, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={URGENCY_COLORS[entry.originalName] || "#888"} 
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">Sem dados</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Map */}
            <UrgentRequestsMap />
          </TabsContent>

          <TabsContent value="trends" className="mt-6 space-y-6">
            {/* Key Metrics */}
            <div className="grid gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total de Doações</CardTitle>
                  <Droplets className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {donationTrends.reduce((sum, d) => sum + d.count, 0)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Nos últimos {timeRange} dias
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Média Diária</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {(donationTrends.reduce((sum, d) => sum + d.count, 0) / parseInt(timeRange)).toFixed(1)}
                  </div>
                  <p className="text-xs text-muted-foreground">Doações por dia</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Tipos Ativos</CardTitle>
                  <Droplets className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {bloodTypeDistribution.length}
                  </div>
                  <p className="text-xs text-muted-foreground">Tipos sanguíneos</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Taxa de Crescimento</CardTitle>
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">+12.5%</div>
                  <p className="text-xs text-muted-foreground">Vs. período anterior</p>
                </CardContent>
              </Card>
            </div>

            {/* Charts Row 1 */}
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Tendência de Doações</CardTitle>
                </CardHeader>
                <CardContent>
                  {donationTrends.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={donationTrends}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey="count" 
                          name="Doações"
                          stroke="hsl(var(--primary))" 
                          strokeWidth={2}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">Sem dados de tendência</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Distribuição por Tipo Sanguíneo</CardTitle>
                </CardHeader>
                <CardContent>
                  {bloodTypeDistribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={bloodTypeDistribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => 
                            `${name} (${(percent * 100).toFixed(0)}%)`
                          }
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {bloodTypeDistribution.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={BLOOD_TYPE_COLORS[entry.name] || "#888"} 
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground text-center py-4">Sem dados</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Charts Row 2 */}
            <Card>
              <CardHeader>
                <CardTitle>Crescimento Mensal</CardTitle>
              </CardHeader>
              <CardContent>
                {monthlyGrowth.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={monthlyGrowth}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="donors" name="Novos Doadores" fill="#3b82f6" />
                      <Bar dataKey="donations" name="Doações" fill="#10b981" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-muted-foreground text-center py-4">Sem dados de crescimento</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
