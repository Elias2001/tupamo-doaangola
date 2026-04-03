import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Users, AlertTriangle, Heart, Award, CheckCircle, Trophy, Clock, Droplet } from "lucide-react";
import { differenceInDays, addDays, parseISO } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { useRoles } from "@/hooks/useRoles";
import { useDonorDashboard, useManagerDashboard } from "@/hooks/useDashboardData";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RecentDonationsCard } from "@/components/dashboard/RecentDonationsCard";
import { RecentBadgesCard } from "@/components/dashboard/RecentBadgesCard";
import { HospitalStatsCards } from "@/components/dashboard/HospitalStatsCards";
import { QuickActionsCard } from "@/components/dashboard/QuickActionsCard";
import { NotificationMetricsCard } from "@/components/dashboard/NotificationMetricsCard";
import { DonorImpactCard } from "@/components/dashboard/DonorImpactCard";
import { DonorOnboardingModal } from "@/components/onboarding/DonorOnboardingModal";
import { OrganizationFilter } from "@/components/dashboard/OrganizationFilter";
import { DashboardSkeleton } from "@/components/ui/skeletons";
import { TechnicianDashboardCards } from "@/components/dashboard/TechnicianDashboardCards";
import { TodayAppointmentsList } from "@/components/dashboard/TodayAppointmentsList";
import { TechnicianQuickActions } from "@/components/dashboard/TechnicianQuickActions";
import { CriticalStockAlert } from "@/components/dashboard/CriticalStockAlert";
import { NextDonationCard } from "@/components/dashboard/NextDonationCard";

export default function Dashboard() {
  const { profile } = useAuth();
  const { isDonor, isAdmin, canManage, isTechnician, loading: rolesLoading } = useRoles();
  const { userOrganization } = useUserOrganization();
  const userOrgId = userOrganization?.organization_id || null;
  
  // Determine view based on role (simplified - no context switching)
  const showTechnicianView = isTechnician;
  const showDonorView = isDonor && !isTechnician && !canManage;
  const showManagerView = !showTechnicianView && !showDonorView;
  
  // For admins, allow selecting any org; for managers, use their org
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const effectiveOrgId = isAdmin ? selectedOrgId : userOrgId;

  const { data: donorData, isLoading: donorLoading } = useDonorDashboard(
    profile?.id,
    showDonorView && !rolesLoading
  );

  const { data: managerData, isLoading: managerLoading } = useManagerDashboard(
    showManagerView && !rolesLoading && !!profile,
    effectiveOrgId
  );

  const loading = rolesLoading || (showDonorView ? donorLoading : managerLoading);
  
  const stats = showDonorView ? donorData?.stats : managerData?.stats;
  const recentRequests = managerData?.recentRequests || [];
  const recentDonations = showDonorView ? donorData?.recentDonations : managerData?.recentDonations;
  const recentBadges = donorData?.recentBadges || [];
  const notificationMetrics = managerData?.notificationMetrics || {
    totalSentThisWeek: 0,
    urgentNotifications: 0,
    normalNotifications: 0,
    bloodTypeDemand: [],
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "critical":
        return "destructive";
      case "high":
        return "warning";
      case "medium":
        return "default";
      default:
        return "secondary";
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Dashboard</h1>
            <p className="text-sm text-muted-foreground">Carregando dados...</p>
          </div>
          <DashboardSkeleton />
        </div>
      </DashboardLayout>
    );
  }

  const totalDonors = stats?.totalDonors || 0;
  const donationsThisMonth = stats?.donationsThisMonth || 0;
  const criticalAlerts = stats?.criticalAlerts || 0;
  const growthRate = stats?.growthRate || "0";

  // Donor-specific data
  const donorInfo = donorData?.donor;
  const totalDonations = donorInfo?.total_donations || 0;
  const donorPoints = donorInfo?.points || 0;
  const isEligible = donorInfo?.is_eligible ?? true;
  const badgesCount = recentBadges.length;

  // Calculate days until eligible (56 days for men, 90 days for women)
  const calculateDaysUntilEligible = () => {
    if (!donorInfo?.last_donation_date || isEligible) return null;
    const lastDonation = parseISO(donorInfo.last_donation_date);
    const waitDays = donorInfo.gender === "female" ? 90 : 56;
    const eligibleDate = addDays(lastDonation, waitDays);
    const daysRemaining = differenceInDays(eligibleDate, new Date());
    return Math.max(0, daysRemaining);
  };

  const daysUntilEligible = calculateDaysUntilEligible();

  // Technician Dashboard
  if (showTechnicianView) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Dashboard Operacional</h1>
            <p className="text-sm text-muted-foreground">
              {userOrganization?.organization_name 
                ? `Operações de ${userOrganization.organization_name}`
                : "Painel do Banco de Sangue"
              }
            </p>
          </div>

          {/* Technician Stats Cards */}
          <TechnicianDashboardCards organizationId={userOrgId || undefined} />

          {/* Critical Stock Alert */}
          <CriticalStockAlert />

          {/* Quick Actions */}
          <TechnicianQuickActions />

          {/* Today's Appointments */}
          <TodayAppointmentsList organizationId={userOrgId || undefined} />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Dashboard</h1>
            <p className="text-xs md:text-sm text-muted-foreground">
              {showDonorView
                ? "Seu painel de doador" 
                : stats?.organizationName 
                  ? `Dados de ${stats.organizationName}`
                  : "Visão geral do sistema de gestão de sangue"
              }
            </p>
          </div>
          
          {/* Organization Filter for Admins */}
          {showManagerView && isAdmin && (
            <OrganizationFilter
              selectedOrgId={selectedOrgId}
              onSelectOrg={setSelectedOrgId}
              userOrgId={userOrgId}
            />
          )}
        </div>

        {/* Manager Stats Cards */}
        {showManagerView && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 md:pt-6 px-3 md:px-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs md:text-sm font-medium text-muted-foreground">Doadores Ativos</p>
                    <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2">{totalDonors}</p>
                    <p className="text-xs text-muted-foreground mt-1">Doadores cadastrados</p>
                  </div>
                  <div className="p-2 md:p-3 bg-muted rounded-lg shrink-0">
                    <Users className="h-5 w-5 md:h-6 md:w-6 text-muted-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 md:pt-6 px-3 md:px-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs md:text-sm font-medium text-muted-foreground">Doações Este Mês</p>
                    <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2">{donationsThisMonth}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {growthRate ? `${Number(growthRate) > 0 ? '+' : ''}${growthRate}% vs. mês anterior` : "Doações registradas"}
                    </p>
                  </div>
                  <div className="p-2 md:p-3 bg-muted rounded-lg shrink-0">
                    <Heart className="h-5 w-5 md:h-6 md:w-6 text-muted-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={`hover:shadow-md transition-shadow ${criticalAlerts > 0 ? 'border-destructive' : ''}`}>
              <CardContent className="pt-4 md:pt-6 px-3 md:px-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs md:text-sm font-medium text-muted-foreground">Pedidos Urgentes</p>
                    <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2">{criticalAlerts}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {criticalAlerts > 0 ? "Atenção necessária" : "Tudo OK"}
                    </p>
                  </div>
                  <div className={`p-2 md:p-3 rounded-lg shrink-0 ${criticalAlerts > 0 ? 'bg-destructive/10' : 'bg-muted'}`}>
                    <AlertTriangle className={`h-5 w-5 md:h-6 md:w-6 ${criticalAlerts > 0 ? 'text-destructive' : 'text-muted-foreground'}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Donor Stats Cards */}
        {showDonorView && (
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 md:pt-6 px-3 md:px-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs md:text-sm font-medium text-muted-foreground">Minhas Doações</p>
                    <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2">{totalDonations}</p>
                    <p className="text-xs text-muted-foreground mt-1">Doações realizadas</p>
                  </div>
                  <div className="p-2 md:p-3 bg-primary/10 rounded-lg shrink-0">
                    <Droplet className="h-5 w-5 md:h-6 md:w-6 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 md:pt-6 px-3 md:px-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs md:text-sm font-medium text-muted-foreground">Meus Pontos</p>
                    <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2">{donorPoints}</p>
                    <p className="text-xs text-muted-foreground mt-1">Pontos acumulados</p>
                  </div>
                  <div className="p-2 md:p-3 bg-amber-500/10 rounded-lg shrink-0">
                    <Award className="h-5 w-5 md:h-6 md:w-6 text-amber-500" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="pt-4 md:pt-6 px-3 md:px-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs md:text-sm font-medium text-muted-foreground">Conquistas</p>
                    <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2">{badgesCount}</p>
                    <p className="text-xs text-muted-foreground mt-1">Badges conquistadas</p>
                  </div>
                  <div className="p-2 md:p-3 bg-purple-500/10 rounded-lg shrink-0">
                    <Trophy className="h-5 w-5 md:h-6 md:w-6 text-purple-500" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={`hover:shadow-md transition-shadow ${isEligible ? 'border-green-500/50' : 'border-amber-500/50'}`}>
              <CardContent className="pt-4 md:pt-6 px-3 md:px-6">
                <div className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs md:text-sm font-medium text-muted-foreground">Elegibilidade</p>
                    {isEligible ? (
                      <>
                        <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2 text-green-600">Apto</p>
                        <p className="text-xs text-muted-foreground mt-1">Pode doar agora</p>
                      </>
                    ) : (
                      <>
                        <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2 text-amber-600">
                          {daysUntilEligible !== null ? `${daysUntilEligible} dias` : "Aguarde"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {daysUntilEligible !== null ? "até poder doar" : "Período de espera"}
                        </p>
                      </>
                    )}
                  </div>
                  <div className={`p-2 md:p-3 rounded-lg shrink-0 ${isEligible ? 'bg-green-500/10' : 'bg-amber-500/10'}`}>
                    {isEligible ? (
                      <CheckCircle className="h-5 w-5 md:h-6 md:w-6 text-green-500" />
                    ) : (
                      <Clock className="h-5 w-5 md:h-6 md:w-6 text-amber-500" />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Next Donation Card - CTA for donors */}
        {showDonorView && <NextDonationCard />}

        {/* Donor Impact Card */}
        {showDonorView && <DonorImpactCard />}

        {showDonorView && <RecentBadgesCard badges={recentBadges} loading={loading} />}

        {/* Hospital-specific stats */}
        {showManagerView && (
          <HospitalStatsCards
            pendingRequests={stats?.pendingRequests || 0}
            activeCampaigns={stats?.activeCampaigns || 0}
            notificationsSentToday={stats?.notificationsSentToday || 0}
          />
        )}

        {/* Quick Actions for managers */}
        {showManagerView && <QuickActionsCard />}

        {showManagerView && (
          <NotificationMetricsCard metrics={notificationMetrics} loading={loading} />
        )}

        {showManagerView && (
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 md:px-6">
              <CardTitle className="text-lg md:text-xl font-bold">Pedidos Recentes</CardTitle>
              <Button variant="link" className="text-primary p-0 h-auto" onClick={() => window.location.href = "/requests"}>
                Ver todos os pedidos
              </Button>
            </CardHeader>
            <CardContent className="px-0 md:px-6">
              {/* Mobile: card list */}
              <div className="md:hidden space-y-3 px-3">
                {recentRequests.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">Nenhum pedido recente</p>
                ) : (
                  recentRequests.map((request) => (
                    <div key={request.id} className="border rounded-lg p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm">{request.hospital_name}</span>
                        <Badge variant={getUrgencyColor(request.urgency) as any} className="text-xs">
                          {request.urgency}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Badge variant="outline" className="text-xs">{request.blood_type}</Badge>
                        <span>{request.quantity_needed} ml</span>
                        <Badge variant="secondary" className="text-xs ml-auto">{request.status}</Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {/* Desktop: table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Hospital</TableHead>
                      <TableHead>Tipo Sanguíneo</TableHead>
                      <TableHead>Quantidade</TableHead>
                      <TableHead>Urgência</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentRequests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{request.hospital_name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{request.blood_type}</Badge>
                        </TableCell>
                        <TableCell>{request.quantity_needed} ml</TableCell>
                        <TableCell>
                          <Badge variant={getUrgencyColor(request.urgency) as any}>
                            {request.urgency}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{request.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {recentRequests.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          Nenhum pedido recente
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Donations */}
        <RecentDonationsCard donations={recentDonations || []} loading={loading} />

        {/* Donor Onboarding Modal */}
        {showDonorView && isDonor && <DonorOnboardingModal />}
      </div>
    </DashboardLayout>
  );
}
