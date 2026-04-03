import { useRoles } from "@/hooks/useRoles";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { ScrollableTabsList, ScrollableTabsTrigger } from "@/components/ui/scrollable-tabs";
import { CheckCircle } from "lucide-react";
import { UserManagementTab } from "@/components/users/UserManagementTab";
import { WhatsAppPreview } from "@/components/notifications/WhatsAppPreview";
import { SecurityTab } from "@/components/settings/SecurityTab";
import { AuditTab } from "@/components/settings/AuditTab";
import { RolesManagementTab } from "@/components/settings/RolesManagementTab";

const systemInfo = {
  organization: "DoaAngola",
  version: "1.0.0",
  lastUpdate: "2024-03-20",
  hostname: "doaangola.lovable.app",
  dbVersion: "PostgreSQL 15.3",
  region: "Europa (West)",
  node: "gkrbbrkvqscajzhjqtxd",
};

export default function Settings() {
  const { isAdmin, loading: rolesLoading } = useRoles();

  if (rolesLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Carregando...</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Configurações do Sistema</h1>
        </div>

        {/* System Info Card */}
        <Card>
          <CardHeader>
            <CardTitle>Informações do Sistema</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <Label className="text-muted-foreground">Organização</Label>
                <p className="font-medium">{systemInfo.organization}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Versão</Label>
                <p className="font-medium">{systemInfo.version}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Última atualização</Label>
                <div className="flex items-center gap-2">
                  <p className="font-medium">{systemInfo.lastUpdate}</p>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground">Hostname</Label>
                <p className="font-medium text-sm">{systemInfo.hostname}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Base de Dados</Label>
                <p className="font-medium">{systemInfo.dbVersion}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Região</Label>
                <p className="font-medium">{systemInfo.region}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Nó</Label>
                <p className="font-medium text-sm">{systemInfo.node}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Settings Tabs */}
        <Tabs defaultValue="integration" className="space-y-6">
          <ScrollableTabsList>
            <ScrollableTabsTrigger value="integration">Integração</ScrollableTabsTrigger>
            {isAdmin && <ScrollableTabsTrigger value="users">Usuários</ScrollableTabsTrigger>}
            {isAdmin && <ScrollableTabsTrigger value="roles">Roles</ScrollableTabsTrigger>}
            <ScrollableTabsTrigger value="security">Segurança</ScrollableTabsTrigger>
            {isAdmin && <ScrollableTabsTrigger value="audit">Auditoria</ScrollableTabsTrigger>}
          </ScrollableTabsList>

          {/* Integration Tab */}
          <TabsContent value="integration" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <WhatsAppPreview />
              <Card>
                <CardHeader>
                  <CardTitle>Outras Integrações</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="border rounded-lg p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">SMS Gateway</p>
                        <p className="text-sm text-muted-foreground">Envio de SMS via Twilio</p>
                      </div>
                      <Button variant="outline" size="sm" disabled>Em breve</Button>
                    </div>
                  </div>
                  <div className="border rounded-lg p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Google Calendar</p>
                        <p className="text-sm text-muted-foreground">Sincronização de agendamentos</p>
                      </div>
                      <Button variant="outline" size="sm" disabled>Em breve</Button>
                    </div>
                  </div>
                  <div className="border rounded-lg p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Mapbox</p>
                        <p className="text-sm text-muted-foreground">Mapas e localização</p>
                      </div>
                      <Button variant="outline" size="sm" className="bg-success/10 text-success border-success">Ativo</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="users">
            <UserManagementTab />
          </TabsContent>

          <TabsContent value="roles">
            <RolesManagementTab />
          </TabsContent>

          <TabsContent value="security">
            <SecurityTab />
          </TabsContent>

          <TabsContent value="audit">
            <AuditTab />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
