import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Heart, MapPin, Clock, XCircle, Loader2 } from "lucide-react";

interface Volunteer {
  id: string;
  status: string;
  notes: string | null;
  created_at: string;
  hospital_requests: {
    id: string;
    hospital_name: string;
    blood_type: string | null;
    urgency: string;
    status: string;
  };
}

interface MyVolunteersListProps {
  donorId: string;
}

export function MyVolunteersList({ donorId }: MyVolunteersListProps) {
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVolunteers();

    const channel = supabase
      .channel("my-volunteers-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "request_volunteers" },
        () => fetchVolunteers()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [donorId]);

  const fetchVolunteers = async () => {
    try {
      const { data, error } = await supabase
        .from("request_volunteers")
        .select(`
          id,
          status,
          notes,
          created_at,
          hospital_requests (
            id,
            hospital_name,
            blood_type,
            urgency,
            status
          )
        `)
        .eq("donor_id", donorId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setVolunteers((data as any) || []);
    } catch (error) {
      console.error("Error fetching volunteers:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (volunteerId: string) => {
    try {
      const { error } = await supabase
        .from("request_volunteers")
        .update({ status: "cancelled" })
        .eq("id", volunteerId);

      if (error) throw error;
      toast.success("Voluntariado cancelado");
      fetchVolunteers();
    } catch (error) {
      console.error("Error cancelling volunteer:", error);
      toast.error("Erro ao cancelar voluntariado");
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: any; label: string }> = {
      available: { variant: "secondary", label: "Disponível" },
      contacted: { variant: "default", label: "Contactado" },
      confirmed: { variant: "default", label: "Confirmado" },
      donated: { variant: "default", label: "Doou" },
      cancelled: { variant: "outline", label: "Cancelado" },
    };
    const { variant, label } = config[status] || { variant: "default", label: status };
    return <Badge variant={variant}>{label}</Badge>;
  };

  const getRequestStatusBadge = (status: string) => {
    const config: Record<string, { variant: any; label: string }> = {
      pending: { variant: "secondary", label: "Aguardando" },
      approved: { variant: "default", label: "Aprovado" },
      in_progress: { variant: "outline", label: "Em Andamento" },
      completed: { variant: "default", label: "Concluído" },
      delivered: { variant: "default", label: "Entregue" },
    };
    const { variant, label } = config[status] || { variant: "default", label: status };
    return <Badge variant={variant}>{label}</Badge>;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            Meus Voluntariados
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-primary" />
          Meus Voluntariados
        </CardTitle>
      </CardHeader>
      <CardContent>
        {volunteers.length === 0 ? (
          <div className="text-center py-8">
            <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
              <Heart className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground text-sm">
              Você ainda não se voluntariou para nenhum pedido.
            </p>
            <p className="text-muted-foreground text-sm mt-1">
              Veja os pedidos ativos e ajude quem precisa!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {volunteers.map((volunteer) => (
              <div
                key={volunteer.id}
                className="border rounded-lg p-4 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {getStatusBadge(volunteer.status)}
                      {getRequestStatusBadge(volunteer.hospital_requests.status)}
                    </div>
                    <h4 className="font-medium flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      {volunteer.hospital_requests.hospital_name}
                    </h4>
                  </div>
                  {volunteer.hospital_requests.blood_type && (
                    <div className="text-xl font-bold text-primary">
                      {volunteer.hospital_requests.blood_type}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  {new Date(volunteer.created_at).toLocaleDateString("pt-BR")}
                </div>

                {volunteer.notes && (
                  <p className="text-sm text-muted-foreground bg-muted/50 p-2 rounded">
                    {volunteer.notes}
                  </p>
                )}

                {volunteer.status === "available" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleCancel(volunteer.id)}
                  >
                    <XCircle className="h-4 w-4 mr-1" />
                    Cancelar
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
