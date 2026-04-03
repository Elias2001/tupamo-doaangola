import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Heart } from "lucide-react";

interface RecentDonation {
  id: string;
  scheduled_date: string;
  status: string;
  location: string;
  donors?: {
    blood_type: string;
    profiles?: {
      full_name: string;
    };
  };
}

interface RecentDonationsCardProps {
  donations: RecentDonation[];
  loading?: boolean;
  isDonor?: boolean;
}

export function RecentDonationsCard({ donations, loading, isDonor = false }: RecentDonationsCardProps) {
  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: any; label: string }> = {
      completed: { variant: "default", label: "Completa" },
      scheduled: { variant: "secondary", label: "Agendada" },
      cancelled: { variant: "destructive", label: "Cancelada" },
      in_progress: { variant: "outline", label: "Em Progresso" },
    };

    return statusMap[status] || { variant: "outline", label: status };
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <Heart className="h-5 w-5" />
            Doações Recentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 flex items-center justify-center">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-xl font-bold flex items-center gap-2">
          <Heart className="h-5 w-5" />
          Doações Recentes
        </CardTitle>
        {!isDonor && (
          <Button variant="link" className="text-primary" onClick={() => window.location.href = "/donors"}>
            Ver todas
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {donations.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Nenhuma doação recente encontrada
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {!isDonor && <TableHead>Doador</TableHead>}
                  {!isDonor && <TableHead>Tipo</TableHead>}
                  <TableHead>Data</TableHead>
                  <TableHead>Local</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {donations.map((donation) => {
                  const statusInfo = getStatusBadge(donation.status);
                  return (
                    <TableRow key={donation.id}>
                      {!isDonor && (
                        <TableCell className="font-medium">
                          {donation.donors?.profiles?.full_name || "N/A"}
                        </TableCell>
                      )}
                      {!isDonor && (
                        <TableCell>
                          <Badge variant="outline" className="font-semibold">
                            {donation.donors?.blood_type || "N/A"}
                          </Badge>
                        </TableCell>
                      )}
                      <TableCell>
                        {new Date(donation.scheduled_date).toLocaleDateString("pt-PT", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}
                      </TableCell>
                      <TableCell>{donation.location}</TableCell>
                      <TableCell>
                        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
