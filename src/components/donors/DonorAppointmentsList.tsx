import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, RefreshCw, Clock, MapPin, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface DonorAppointmentsListProps {
  appointments: any[];
  loading: boolean;
  canManage: boolean;
  onRefresh: () => void;
  onStatusChange?: (appointmentId: string, newStatus: string) => void;
}

export function DonorAppointmentsList({
  appointments,
  loading,
  canManage,
  onRefresh,
  onStatusChange,
}: DonorAppointmentsListProps) {
  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      scheduled: { variant: "default", label: "Agendado" },
      completed: { variant: "secondary", label: "Completado" },
      cancelled: { variant: "destructive", label: "Cancelado" },
    };
    return variants[status] || { variant: "outline", label: status };
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando agendamentos...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (appointments.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <Calendar className="h-8 w-8 text-muted-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Nenhum agendamento futuro</h3>
              <p className="text-muted-foreground text-sm mt-1">
                {canManage
                  ? "Não há agendamentos futuros no momento."
                  : "Você não tem agendamentos futuros no momento."}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Agendamentos Futuros
        </CardTitle>
        <Button variant="outline" size="sm" onClick={onRefresh}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Atualizar
        </Button>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {canManage && <TableHead>Doador</TableHead>}
                <TableHead>Data e Hora</TableHead>
                <TableHead>Tipo Sanguíneo</TableHead>
                <TableHead>Local</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Observações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments.map((appointment) => {
                const statusInfo = getStatusBadge(appointment.status);
                return (
                  <TableRow key={appointment.id}>
                    {canManage && (
                      <TableCell className="font-medium">
                        {appointment.donors?.profiles?.full_name || "N/A"}
                      </TableCell>
                    )}
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span>
                          {format(new Date(appointment.scheduled_date), "dd/MM/yyyy 'às' HH:mm", {
                            locale: ptBR,
                          })}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-semibold">
                        {appointment.donors?.blood_type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <MapPin className="h-3 w-3 text-muted-foreground" />
                        {appointment.location}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <div className="flex items-start gap-1 text-sm text-muted-foreground">
                        {appointment.notes ? (
                          <>
                            <AlertCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                            <span className="truncate">{appointment.notes}</span>
                          </>
                        ) : (
                          <span className="text-muted-foreground/50">-</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
