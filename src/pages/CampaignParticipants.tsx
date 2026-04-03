import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Users, Search, Mail, Phone, Calendar, Loader2 } from "lucide-react";

interface Participant {
  id: string;
  user_id: string;
  status: string;
  created_at: string;
  profile: {
    full_name: string;
    email: string;
    phone: string | null;
  } | null;
  donor: {
    blood_type: string;
    city: string;
  } | null;
}

interface Campaign {
  id: string;
  title: string;
  blood_type: string | null;
  status: string;
}

export default function CampaignParticipants() {
  const { id } = useParams<{ id: string }>();
  const { loading: rolesLoading } = useRoles();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (id && !rolesLoading) {
      fetchData();
    }
  }, [id, rolesLoading]);

  const fetchData = async () => {
    try {
      // Fetch campaign
      const { data: campaignData, error: campaignError } = await supabase
        .from("campaigns")
        .select("id, title, blood_type, status")
        .eq("id", id)
        .single();

      if (campaignError) throw campaignError;
      setCampaign(campaignData);

      // Fetch participants with profile and donor info
      const { data: participantsData, error: participantsError } = await supabase
        .from("campaign_participants")
        .select(`
          id,
          user_id,
          status,
          created_at
        `)
        .eq("campaign_id", id)
        .order("created_at", { ascending: false });

      if (participantsError) throw participantsError;

      // Fetch profiles and donors for each participant
      const enrichedParticipants = await Promise.all(
        (participantsData || []).map(async (p) => {
          const [profileRes, donorRes] = await Promise.all([
            supabase
              .from("profiles")
              .select("full_name, email, phone")
              .eq("id", p.user_id)
              .single(),
            supabase
              .from("donors")
              .select("blood_type, city")
              .eq("user_id", p.user_id)
              .single(),
          ]);

          return {
            ...p,
            profile: profileRes.data,
            donor: donorRes.data,
          };
        })
      );

      setParticipants(enrichedParticipants);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  };

  const updateParticipantStatus = async (participantId: string, newStatus: string) => {
    setUpdatingId(participantId);
    try {
      const { error } = await supabase
        .from("campaign_participants")
        .update({ status: newStatus })
        .eq("id", participantId);

      if (error) throw error;

      setParticipants((prev) =>
        prev.map((p) =>
          p.id === participantId ? { ...p, status: newStatus } : p
        )
      );
      toast.success("Status atualizado!");
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Erro ao atualizar status");
    } finally {
      setUpdatingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "outline" | "destructive"; label: string }> = {
      interested: { variant: "secondary", label: "Interessado" },
      confirmed: { variant: "default", label: "Confirmado" },
      donated: { variant: "outline", label: "Doou" },
      cancelled: { variant: "destructive", label: "Cancelado" },
    };
    const { variant, label } = config[status] || { variant: "secondary", label: status };
    return <Badge variant={variant}>{label}</Badge>;
  };

  const filteredParticipants = participants.filter((p) => {
    const matchesSearch =
      !searchTerm ||
      p.profile?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.profile?.email?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "all" || p.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  if (loading || rolesLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (!campaign) {
    return (
      <DashboardLayout>
        <div className="text-center py-10">
          <p className="text-muted-foreground">Campanha não encontrada</p>
          <Button asChild className="mt-4">
            <Link to="/campaigns">Voltar às Campanhas</Link>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/campaigns">
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Participantes da Campanha</h1>
            <p className="text-muted-foreground">{campaign.title}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4 text-center">
              <Users className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold">{participants.length}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold">
                {participants.filter((p) => p.status === "interested").length}
              </p>
              <p className="text-xs text-muted-foreground">Interessados</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold">
                {participants.filter((p) => p.status === "confirmed").length}
              </p>
              <p className="text-xs text-muted-foreground">Confirmados</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 text-center">
              <p className="text-2xl font-bold">
                {participants.filter((p) => p.status === "donated").length}
              </p>
              <p className="text-xs text-muted-foreground">Doaram</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Lista de Participantes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nome ou email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filtrar por status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  <SelectItem value="interested">Interessados</SelectItem>
                  <SelectItem value="confirmed">Confirmados</SelectItem>
                  <SelectItem value="donated">Doaram</SelectItem>
                  <SelectItem value="cancelled">Cancelados</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {filteredParticipants.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Nenhum participante encontrado
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Contato</TableHead>
                      <TableHead>Tipo Sanguíneo</TableHead>
                      <TableHead>Data de Inscrição</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredParticipants.map((participant) => (
                      <TableRow key={participant.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">
                              {participant.profile?.full_name || "—"}
                            </p>
                            {participant.donor?.city && (
                              <p className="text-xs text-muted-foreground">
                                {participant.donor.city}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {participant.profile?.email && (
                              <div className="flex items-center gap-1 text-sm">
                                <Mail className="h-3 w-3" />
                                <a
                                  href={`mailto:${participant.profile.email}`}
                                  className="hover:underline"
                                >
                                  {participant.profile.email}
                                </a>
                              </div>
                            )}
                            {participant.profile?.phone && (
                              <div className="flex items-center gap-1 text-sm">
                                <Phone className="h-3 w-3" />
                                <a
                                  href={`tel:${participant.profile.phone}`}
                                  className="hover:underline"
                                >
                                  {participant.profile.phone}
                                </a>
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {participant.donor?.blood_type || "—"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {new Date(participant.created_at).toLocaleDateString("pt-AO")}
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(participant.status)}</TableCell>
                        <TableCell>
                          <Select
                            value={participant.status}
                            onValueChange={(value) =>
                              updateParticipantStatus(participant.id, value)
                            }
                            disabled={updatingId === participant.id}
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="interested">Interessado</SelectItem>
                              <SelectItem value="confirmed">Confirmado</SelectItem>
                              <SelectItem value="donated">Doou</SelectItem>
                              <SelectItem value="cancelled">Cancelado</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
