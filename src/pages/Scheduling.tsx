import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRoles } from "@/hooks/useRoles";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { SlotManagement } from "@/components/scheduling/SlotManagement";
import { DonorScheduling } from "@/components/scheduling/DonorScheduling";
import { TodayAppointmentsList } from "@/components/dashboard/TodayAppointmentsList";
import { Calendar, Settings, Clock } from "lucide-react";

export default function Scheduling() {
  const { canManage, isDonor, isTechnician, loading } = useRoles();
  const { userOrganization } = useUserOrganization();
  const userOrgId = userOrganization?.organization_id || undefined;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Donors only see the booking interface
  if (isDonor && !canManage && !isTechnician) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Agendar Doação</h1>
            <p className="text-muted-foreground">
              Escolha um horário disponível e agende sua próxima doação de sangue
            </p>
          </div>
          <DonorScheduling />
        </div>
      </DashboardLayout>
    );
  }

  // Technicians see today's bookings focused view
  if (isTechnician && !canManage) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Clock className="h-8 w-8 text-primary" />
              Agendamentos do Dia
            </h1>
            <p className="text-muted-foreground">
              Gerencie os doadores agendados para hoje
            </p>
          </div>
          <TodayAppointmentsList organizationId={userOrgId} />
        </div>
      </DashboardLayout>
    );
  }

  // Managers see both tabs
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Sistema de Agendamento</h1>
          <p className="text-muted-foreground">
            Gerencie horários de atendimento e visualize agendamentos
          </p>
        </div>

        <Tabs defaultValue="management" className="space-y-6">
          <TabsList>
            <TabsTrigger value="management" className="gap-2">
              <Settings className="h-4 w-4" />
              Gerenciar Horários
            </TabsTrigger>
            <TabsTrigger value="calendar" className="gap-2">
              <Calendar className="h-4 w-4" />
              Calendário de Doador
            </TabsTrigger>
          </TabsList>

          <TabsContent value="management">
            <SlotManagement />
          </TabsContent>

          <TabsContent value="calendar">
            <DonorScheduling />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
