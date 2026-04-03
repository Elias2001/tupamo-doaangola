import { Card, CardContent } from "@/components/ui/card";
import { Users, Shield, CheckCircle, Clock } from "lucide-react";

interface MemberStatsCardsProps {
  members: any[];
}

export function MemberStatsCards({ members }: MemberStatsCardsProps) {
  const adminCount = members.filter((m: any) => m.role === "admin").length;
  const managerCount = members.filter((m: any) => m.role === "manager").length;
  const technicianCount = members.filter((m: any) => m.role === "technician" || m.role === "staff").length;

  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total de Membros</p>
              <p className="text-3xl font-bold mt-2">{members.length}</p>
            </div>
            <div className="p-3 bg-primary/10 rounded-lg">
              <Users className="h-6 w-6 text-primary" />
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Administradores</p>
              <p className="text-3xl font-bold mt-2">{adminCount}</p>
            </div>
            <div className="p-3 bg-destructive/10 rounded-lg">
              <Shield className="h-6 w-6 text-destructive" />
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Gestores</p>
              <p className="text-3xl font-bold mt-2">{managerCount}</p>
            </div>
            <div className="p-3 bg-accent/50 rounded-lg">
              <CheckCircle className="h-6 w-6 text-accent-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Técnicos</p>
              <p className="text-3xl font-bold mt-2">{technicianCount}</p>
            </div>
            <div className="p-3 bg-secondary rounded-lg">
              <Clock className="h-6 w-6 text-secondary-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
