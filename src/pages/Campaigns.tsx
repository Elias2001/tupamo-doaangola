import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRoles } from "@/hooks/useRoles";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { EditCampaignDialog } from "@/components/campaigns/EditCampaignDialog";
import { DeleteCampaignDialog } from "@/components/campaigns/DeleteCampaignDialog";
import { ShareCampaignButtons } from "@/components/campaigns/ShareCampaignButtons";
import { ParticipateDialog } from "@/components/campaigns/ParticipateDialog";
import { CampaignStatsCards } from "@/components/campaigns/CampaignStatsCards";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Calendar, MapPin, Target, Users, Pencil, Trash2, Building2 } from "lucide-react";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
type StatusFilter = "all" | "active" | "completed" | "draft" | "cancelled";

interface Campaign {
  id: string;
  title: string;
  description: string;
  blood_type: string | null;
  goal_quantity: number;
  current_quantity: number;
  start_date: string;
  end_date: string;
  status: string;
  location: string | null;
  image_url: string | null;
  created_at: string;
  participant_count?: number;
  organization_id?: string;
}

export default function Campaigns() {
  const { user } = useAuth();
  const { canManage, isAdmin } = useRoles();
  const { userOrganization, isLoading: orgLoading } = useUserOrganization();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [bloodTypeFilter, setBloodTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    blood_type: "all",
    goal_quantity: "",
    start_date: "",
    end_date: "",
    location: "",
  });

  // Pre-fill location with organization name
  useEffect(() => {
    if (userOrganization?.organization_name && !formData.location) {
      setFormData(prev => ({ ...prev, location: userOrganization.organization_name }));
    }
  }, [userOrganization]);

  useEffect(() => {
    if (!orgLoading) {
      fetchCampaigns();
    }

    const channel = supabase
      .channel("campaigns-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "campaigns" },
        () => { if (!orgLoading) fetchCampaigns(); }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orgLoading, userOrganization?.organization_id]);

  const fetchCampaigns = async () => {
    try {
      // Fetch campaigns - filtered by organization for non-admins
      let campaignsQuery = supabase
        .from("campaigns")
        .select("*")
        .order("created_at", { ascending: false });

      if (!isAdmin && userOrganization?.organization_id) {
        campaignsQuery = campaignsQuery.eq("organization_id", userOrganization.organization_id);
      }

      const { data: campaignsData, error: campaignsError } = await campaignsQuery;

      if (campaignsError) throw campaignsError;

      // Fetch participant counts for all campaigns
      const { data: participantCounts, error: countsError } = await supabase
        .from("campaign_participants")
        .select("campaign_id");

      if (countsError) throw countsError;

      // Count participants per campaign
      const countMap = (participantCounts || []).reduce((acc, p) => {
        acc[p.campaign_id] = (acc[p.campaign_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Merge counts into campaigns
      const campaignsWithCounts = (campaignsData || []).map((c) => ({
        ...c,
        participant_count: countMap[c.id] || 0,
      }));

      setCampaigns(campaignsWithCounts);
    } catch (error) {
      console.error("Error fetching campaigns:", error);
      toast.error("Erro ao carregar campanhas");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!canManage) {
      toast.error("Sem permissão");
      return;
    }

    try {
      const { error } = await supabase.from("campaigns").insert({
        title: formData.title,
        description: formData.description,
        blood_type: formData.blood_type === "all" ? null : (formData.blood_type as any),
        goal_quantity: parseInt(formData.goal_quantity),
        start_date: formData.start_date,
        end_date: formData.end_date,
        location: formData.location || null,
        status: "active" as any,
        created_by: user?.id,
        organization_id: userOrganization?.organization_id || null,
      });

      if (error) throw error;

      toast.success("Campanha criada com sucesso!");
      setIsDialogOpen(false);
      setFormData({
        title: "",
        description: "",
        blood_type: "all",
        goal_quantity: "",
        start_date: "",
        end_date: "",
        location: userOrganization?.organization_name || "",
      });
      await fetchCampaigns();
    } catch (error) {
      console.error("Error creating campaign:", error);
      toast.error("Erro ao criar campanha");
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      draft: "secondary",
      active: "default",
      completed: "outline",
      cancelled: "destructive",
    };
    return <Badge variant={variants[status] || "default"}>{status}</Badge>;
  };

  const getProgressPercentage = (current: number, goal: number) => {
    return Math.min((current / goal) * 100, 100);
  };

  // Calculate statistics
  const stats = useMemo(() => {
    const active = campaigns.filter((c) => c.status === "active").length;
    const completed = campaigns.filter((c) => c.status === "completed");
    const draft = campaigns.filter((c) => c.status === "draft").length;
    const totalParticipants = campaigns.reduce(
      (sum, c) => sum + (c.participant_count || 0),
      0
    );
    const successfulCampaigns = completed.filter(
      (c) => c.current_quantity >= c.goal_quantity
    ).length;
    const successRate = completed.length > 0 ? (successfulCampaigns / completed.length) * 100 : 0;
    const averageParticipants = campaigns.length > 0 ? totalParticipants / campaigns.length : 0;

    return {
      active,
      completed: completed.length,
      draft,
      totalParticipants,
      successRate,
      averageParticipants,
    };
  }, [campaigns]);

  // Filtered campaigns
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((campaign) => {
      const matchesStatus = statusFilter === "all" || campaign.status === statusFilter;
      const matchesBloodType = !bloodTypeFilter || campaign.blood_type === bloodTypeFilter;
      return matchesStatus && matchesBloodType;
    });
  }, [campaigns, statusFilter, bloodTypeFilter]);

  if (loading || orgLoading) {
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
      <div className="space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold">Campanhas de Doação</h1>
              {userOrganization && !isAdmin && (
                <Badge variant="outline" className="hidden sm:flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {userOrganization.organization_name}
                </Badge>
              )}
            </div>
            <p className="text-sm sm:text-base text-muted-foreground">
              {isAdmin ? "Gerencie campanhas de todas as organizações" : "Promova e acompanhe campanhas de doação de sangue"}
            </p>
          </div>
          {canManage && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full sm:w-auto">
                  <Plus className="mr-2 h-4 w-4" />
                  Nova Campanha
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Criar Nova Campanha</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label>Título da Campanha</Label>
                    <Input
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Doação de Sangue - Natal 2025"
                      required
                    />
                  </div>

                  <div>
                    <Label>Descrição</Label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({ ...formData, description: e.target.value })
                      }
                      placeholder="Descrição da campanha..."
                      required
                      rows={3}
                    />
                  </div>

                  <div>
                    <Label>Tipo Sanguíneo (opcional)</Label>
                    <Select
                      value={formData.blood_type}
                      onValueChange={(value) =>
                        setFormData({ ...formData, blood_type: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos os tipos</SelectItem>
                        {BLOOD_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Meta (ml)</Label>
                    <Input
                      type="number"
                      value={formData.goal_quantity}
                      onChange={(e) =>
                        setFormData({ ...formData, goal_quantity: e.target.value })
                      }
                      placeholder="10000"
                      required
                      min="1"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <Label>Data de Início</Label>
                      <Input
                        type="date"
                        value={formData.start_date}
                        onChange={(e) =>
                          setFormData({ ...formData, start_date: e.target.value })
                        }
                        required
                        min={new Date().toISOString().split("T")[0]}
                      />
                    </div>

                    <div>
                      <Label>Data de Término</Label>
                      <Input
                        type="date"
                        value={formData.end_date}
                        onChange={(e) =>
                          setFormData({ ...formData, end_date: e.target.value })
                        }
                        required
                        min={formData.start_date || new Date().toISOString().split("T")[0]}
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Localização (opcional)</Label>
                    <Input
                      value={formData.location}
                      onChange={(e) =>
                        setFormData({ ...formData, location: e.target.value })
                      }
                      placeholder="Hospital Central de Luanda"
                    />
                  </div>

                  <Button type="submit" className="w-full">
                    Criar Campanha
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Stats Cards */}
        <CampaignStatsCards
          activeCount={stats.active}
          completedCount={stats.completed}
          draftCount={stats.draft}
          totalParticipants={stats.totalParticipants}
          successRate={stats.successRate}
          averageParticipants={stats.averageParticipants}
        />

        {/* Status Filters */}
        <div className="flex flex-wrap gap-2">
          {(["all", "active", "completed", "draft", "cancelled"] as StatusFilter[]).map((status) => (
            <Button
              key={status}
              variant={statusFilter === status ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter(status)}
            >
              {status === "all" && "Todas"}
              {status === "active" && "Ativas"}
              {status === "completed" && "Concluídas"}
              {status === "draft" && "Rascunhos"}
              {status === "cancelled" && "Canceladas"}
            </Button>
          ))}
        </div>

        <div className="grid gap-6">
          {filteredCampaigns.length === 0 ? (
            <Card>
              <CardContent className="py-10">
                <div className="text-center text-muted-foreground">
                  Nenhuma campanha encontrada
                </div>
              </CardContent>
            </Card>
          ) : (
            filteredCampaigns.map((campaign) => {
              const progress = getProgressPercentage(
                campaign.current_quantity,
                campaign.goal_quantity
              );
              const daysLeft = Math.ceil(
                (new Date(campaign.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
              );

              return (
                <Card key={campaign.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <CardHeader className="space-y-3">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg line-clamp-2">
                        {campaign.title}
                      </CardTitle>
                      {getStatusBadge(campaign.status)}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {campaign.description}
                    </p>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Progress */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Progresso</span>
                        <span className="font-medium">
                          {campaign.current_quantity}/{campaign.goal_quantity}ml
                        </span>
                      </div>
                      <Progress value={progress} className="h-2" />
                      <div className="text-xs text-muted-foreground text-right">
                        {progress.toFixed(0)}% atingido
                      </div>
                    </div>

                    {/* Meta Info */}
                    <div className="space-y-2 text-sm">
                      {campaign.blood_type && (
                        <div className="flex items-center gap-2">
                          <Target className="h-4 w-4 text-muted-foreground" />
                          <span>Tipo: {campaign.blood_type}</span>
                        </div>
                      )}

                      {campaign.location && (
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="line-clamp-1">{campaign.location}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span>
                          {daysLeft > 0
                            ? `${daysLeft} dias restantes`
                            : "Campanha encerrada"}
                        </span>
                      </div>

                      {canManage ? (
                        <Link 
                          to={`/campaigns/${campaign.id}/participants`}
                          className="flex items-center gap-2 hover:text-primary transition-colors"
                        >
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span className="hover:underline">
                            {campaign.participant_count || 0} interessado{(campaign.participant_count || 0) !== 1 ? "s" : ""}
                          </span>
                        </Link>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span>
                            {campaign.participant_count || 0} interessado{(campaign.participant_count || 0) !== 1 ? "s" : ""}
                          </span>
                        </div>
          )}
        </div>

                    {/* Actions */}
                    <div className="flex gap-2 flex-wrap">
                      {campaign.status === "active" && (
                        <ParticipateDialog campaign={campaign} />
                      )}
                      <ShareCampaignButtons campaign={campaign} />
                      {canManage && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedCampaign(campaign);
                              setEditDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4 mr-1" />
                            Editar
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => {
                              setSelectedCampaign(campaign);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Excluir
                          </Button>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {/* Edit Dialog */}
        {selectedCampaign && (
          <EditCampaignDialog
            open={editDialogOpen}
            onOpenChange={setEditDialogOpen}
            campaign={selectedCampaign}
            onSuccess={fetchCampaigns}
          />
        )}

        {/* Delete Confirmation Dialog */}
        <DeleteCampaignDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          campaign={selectedCampaign}
          onSuccess={fetchCampaigns}
        />
      </div>
    </DashboardLayout>
  );
}
