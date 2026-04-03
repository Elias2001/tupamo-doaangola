import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useRoles } from "@/hooks/useRoles";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { EditRequestDialog } from "@/components/requests/EditRequestDialog";
import { HospitalLocationCapture } from "@/components/requests/HospitalLocationCapture";
import { RequestStatsCards } from "@/components/requests/RequestStatsCards";
import { RequestFilters } from "@/components/requests/RequestFilters";
import { RequestCard } from "@/components/requests/RequestCard";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { ScrollableTabsList, ScrollableTabsTrigger } from "@/components/ui/scrollable-tabs";
import { Plus, Clock, Users, Building2 } from "lucide-react";
import { HospitalSelector } from "@/components/requests/HospitalSelector";
import { toast } from "sonner";
import { DateTimePicker } from "@/components/ui/datetime-picker";

interface Request {
  id: string;
  hospital_name: string;
  blood_type: string;
  quantity_needed: number;
  urgency: string;
  status: string;
  source: string;
  patient_name?: string;
  reason?: string;
  city?: string;
  contact_phone?: string;
  contact_email?: string;
  contact_info?: string;
  tracking_code?: string;
  created_at: string;
  required_by?: string;
  validation_notes?: string;
  donations_count?: number;
  organization_id?: string;
}

export default function Requests() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canManage, isAdmin, loading: rolesLoading } = useRoles();
  const { userOrganization, isLoading: orgLoading } = useUserOrganization();
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<Request | null>(null);
  const [validationNotes, setValidationNotes] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterUrgency, setFilterUrgency] = useState("all");
  const [filterSource, setFilterSource] = useState("all");
  const [activeTab, setActiveTab] = useState("pending");
  const [formData, setFormData] = useState({
    hospital_name: "",
    blood_type: "",
    quantity_needed: "",
    urgency: "medium",
    reason: "",
    required_by: undefined as Date | undefined,
    city: "",
    latitude: null as number | null,
    longitude: null as number | null,
    isHospitalFromList: undefined as boolean | undefined,
  });

  // Pre-fill hospital with organization name for non-admins
  useEffect(() => {
    if (userOrganization?.organization_name && !formData.hospital_name) {
      setFormData(prev => ({ ...prev, hospital_name: userOrganization.organization_name }));
    }
  }, [userOrganization]);

  useEffect(() => {
    if (!orgLoading) {
      fetchRequests();
    }
    
    const channel = supabase
      .channel("hospital_requests_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "hospital_requests",
        },
        () => {
          if (!orgLoading) fetchRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orgLoading, userOrganization?.organization_id]);

  const fetchRequests = async () => {
    try {
      let requestsQuery = supabase
        .from("hospital_requests")
        .select("*")
        .order("created_at", { ascending: false });

      if (!isAdmin && userOrganization?.organization_id) {
        requestsQuery = requestsQuery.eq("organization_id", userOrganization.organization_id);
      }

      const { data: requestsData, error: requestsError } = await requestsQuery;

      if (requestsError) throw requestsError;

      const { data: volunteerCounts, error: volunteerError } = await supabase
        .from("request_volunteers")
        .select("request_id")
        .eq("outcome", "donated");

      if (volunteerError) {
        console.error("Error fetching volunteer counts:", volunteerError);
      }

      const donationsByRequest = (volunteerCounts || []).reduce((acc, v) => {
        acc[v.request_id] = (acc[v.request_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const requestsWithCounts = (requestsData || []).map(req => ({
        ...req,
        donations_count: donationsByRequest[req.id] || 0
      }));

      setRequests(requestsWithCounts);
    } catch (error) {
      console.error("Error fetching requests:", error);
      toast.error("Erro ao carregar pedidos");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const { data: newRequest, error } = await supabase.from("hospital_requests").insert({
        created_by: user?.id,
        status: "approved",
        hospital_name: formData.hospital_name,
        blood_type: formData.blood_type,
        quantity_needed: parseInt(formData.quantity_needed),
        urgency: formData.urgency,
        reason: formData.reason,
        required_by: formData.required_by ? formData.required_by.toISOString() : null,
        city: formData.city || null,
        latitude: formData.latitude,
        longitude: formData.longitude,
        organization_id: userOrganization?.organization_id || null,
      } as any).select().single();

      if (error) throw error;

      if (formData.urgency === 'critical' || formData.urgency === 'high') {
        try {
          await supabase.functions.invoke('send-donor-notification', {
            body: {
              request_id: newRequest.id,
              hospital_name: formData.hospital_name,
              blood_type: formData.blood_type,
              quantity_needed: parseInt(formData.quantity_needed),
              urgency: formData.urgency,
              city: formData.city || null,
              latitude: formData.latitude,
              longitude: formData.longitude,
            }
          });
        } catch (notifyErr) {
          console.error("Error invoking notification function:", notifyErr);
        }
        
        try {
          await supabase.functions.invoke('send-push-notification', {
            body: {
              requestId: newRequest.id,
              hospitalName: formData.hospital_name,
              bloodType: formData.blood_type,
              urgency: formData.urgency,
              city: formData.city || null,
            }
          });
          toast.success("Notificações enviadas aos doadores compatíveis!");
        } catch (pushErr) {
          console.error("Error invoking push notification function:", pushErr);
        }
      }

      toast.success("Pedido criado com sucesso!");
      setDialogOpen(false);
      setFormData({
        hospital_name: "",
        blood_type: "",
        quantity_needed: "",
        urgency: "medium",
        reason: "",
        required_by: undefined,
        city: "",
        latitude: null,
        longitude: null,
        isHospitalFromList: undefined,
      });
      fetchRequests();
    } catch (error: any) {
      console.error("Error creating request:", error);
      toast.error(error.message || "Erro ao criar pedido");
    }
  };

  const sendEmailNotification = async (requestId: string, status: "approved" | "rejected", notes?: string) => {
    try {
      await supabase.functions.invoke("send-request-notification", {
        body: { request_id: requestId, status, validation_notes: notes }
      });
    } catch (err) {
      console.error("Error invoking notification function:", err);
    }
  };

  const handleApprove = async (id: string, bloodType: string) => {
    if (!canManage) {
      toast.error("Sem permissão para aprovar");
      return;
    }

    try {
      const request = requests.find(r => r.id === id);
      
      const { error } = await supabase
        .from("hospital_requests")
        .update({ status: "approved" as any })
        .eq("id", id);

      if (error) throw error;
      toast.success("Pedido aprovado com sucesso!");
      await fetchRequests();
      sendEmailNotification(id, "approved");

      if (request && (request.urgency === 'critical' || request.urgency === 'high')) {
        try {
          await supabase.functions.invoke('send-push-notification', {
            body: {
              requestId: id,
              hospitalName: request.hospital_name,
              bloodType: request.blood_type,
              urgency: request.urgency,
              city: request.city,
            }
          });
        } catch (pushErr) {
          console.error("Error invoking push notification function:", pushErr);
        }
      }
    } catch (error: any) {
      console.error("Error approving request:", error);
      toast.error(error.message || "Erro ao aprovar pedido");
    }
  };

  const handleReject = async (id: string, notes?: string) => {
    if (!canManage) {
      toast.error("Sem permissão para rejeitar");
      return;
    }

    try {
      const { error } = await supabase
        .from("hospital_requests")
        .update({ 
          status: "cancelled" as any,
          validation_notes: notes || null
        })
        .eq("id", id);

      if (error) throw error;
      toast.success("Pedido rejeitado");
      setRejectDialogOpen(false);
      setValidationNotes("");
      setSelectedRequest(null);
      await fetchRequests();
      sendEmailNotification(id, "rejected", notes);
    } catch (error) {
      console.error("Error rejecting request:", error);
      toast.error("Erro ao rejeitar pedido");
    }
  };

  const openRejectDialog = (request: Request) => {
    setSelectedRequest(request);
    setValidationNotes("");
    setRejectDialogOpen(true);
  };

  const getStats = () => ({
    pending: requests.filter((r) => r.status === "pending").length,
    urgent: requests.filter((r) => (r.urgency === "high" || r.urgency === "critical") && r.status === "pending").length,
    approved: requests.filter((r) => r.status === "approved").length,
    completed: requests.filter((r) => r.status === "completed" || r.status === "delivered").length,
    familyPending: requests.filter((r) => r.source === "family" && r.status === "pending").length,
  });

  const filteredRequests = requests.filter((request) => {
    const matchesSearch =
      !searchTerm ||
      request.hospital_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.blood_type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.id.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesUrgency = filterUrgency === "all" || request.urgency === filterUrgency;
    const matchesSource = filterSource === "all" || request.source === filterSource;
    
    const matchesTab =
      activeTab === "all" ||
      (activeTab === "pending" && request.status === "pending") ||
      (activeTab === "family" && request.source === "family" && request.status === "pending") ||
      (activeTab === "approved" && request.status === "approved") ||
      (activeTab === "completed" && (request.status === "completed" || request.status === "delivered")) ||
      (activeTab === "rejected" && request.status === "cancelled");

    return matchesSearch && matchesUrgency && matchesSource && matchesTab;
  });

  const stats = getStats();

  if (loading || rolesLoading || orgLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando pedidos...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-bold">Pedidos de Sangue</h1>
              {userOrganization && !isAdmin && (
                <Badge variant="outline" className="hidden sm:flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {userOrganization.organization_name}
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground">
              {isAdmin ? "Gerencie pedidos de todas as organizações" : "Gerencie pedidos hospitalares e solicitações"}
            </p>
          </div>
          {canManage && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-red-600 hover:bg-red-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Pedido
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Criar Novo Pedido</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="hospital_name">Hospital / Organização</Label>
                      <HospitalSelector
                        value={formData.hospital_name}
                        onChange={(value, orgData) => {
                          setFormData({ 
                            ...formData, 
                            hospital_name: value,
                            city: orgData?.city || formData.city,
                            latitude: orgData?.latitude ?? formData.latitude,
                            longitude: orgData?.longitude ?? formData.longitude,
                            isHospitalFromList: orgData?.isFromList,
                          });
                        }}
                        placeholder="Selecione ou digite o hospital"
                        showSourceBadge={true}
                        isFromList={formData.isHospitalFromList}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="blood_type">Tipo Sanguíneo</Label>
                      <Select
                        value={formData.blood_type}
                        onValueChange={(value) => setFormData({ ...formData, blood_type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent className="bg-popover">
                          {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(type => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="quantity_needed">Quantidade (unidades)</Label>
                      <Input
                        id="quantity_needed"
                        type="number"
                        min="1"
                        value={formData.quantity_needed}
                        onChange={(e) => setFormData({ ...formData, quantity_needed: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="urgency">Urgência</Label>
                      <Select
                        value={formData.urgency}
                        onValueChange={(value) => setFormData({ ...formData, urgency: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover">
                          <SelectItem value="low">Baixa</SelectItem>
                          <SelectItem value="medium">Média</SelectItem>
                          <SelectItem value="high">Alta</SelectItem>
                          <SelectItem value="critical">Crítica</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="required_by">Data Necessária</Label>
                      <DateTimePicker
                        value={formData.required_by}
                        onChange={(date) => setFormData({ ...formData, required_by: date })}
                        placeholder="Selecionar data e hora"
                        minDate={new Date()}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="city">Cidade</Label>
                      <Input
                        id="city"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        placeholder="Ex: Luanda"
                      />
                    </div>
                  </div>
                  
                  <HospitalLocationCapture
                    location={{
                      latitude: formData.latitude,
                      longitude: formData.longitude,
                      city: formData.city,
                    }}
                    onLocationChange={(loc) => setFormData({
                      ...formData,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                      city: loc.city,
                    })}
                  />
                  
                  <div className="space-y-2">
                    <Label htmlFor="reason">Motivo do Pedido</Label>
                    <Textarea
                      id="reason"
                      value={formData.reason}
                      onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                      rows={3}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit">Criar Pedido</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Stats Cards */}
        <RequestStatsCards stats={stats} />

        {/* Filters and List */}
        <Card>
          <CardHeader className="pb-4">
            <RequestFilters
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              filterUrgency={filterUrgency}
              onUrgencyChange={setFilterUrgency}
              filterSource={filterSource}
              onSourceChange={setFilterSource}
            />
          </CardHeader>

          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <ScrollableTabsList className="mb-6">
                <ScrollableTabsTrigger value="pending">
                  Pendentes ({requests.filter((r) => r.status === "pending").length})
                </ScrollableTabsTrigger>
                <ScrollableTabsTrigger value="family">
                  <Users className="h-4 w-4 mr-1" />
                  Familiares ({stats.familyPending})
                </ScrollableTabsTrigger>
                <ScrollableTabsTrigger value="approved">
                  Aprovados ({stats.approved})
                </ScrollableTabsTrigger>
                <ScrollableTabsTrigger value="completed">
                  Concluídos ({stats.completed})
                </ScrollableTabsTrigger>
                <ScrollableTabsTrigger value="rejected">
                  Rejeitados ({requests.filter((r) => r.status === "cancelled").length})
                </ScrollableTabsTrigger>
                <ScrollableTabsTrigger value="all">Todos ({requests.length})</ScrollableTabsTrigger>
              </ScrollableTabsList>

              <TabsContent value={activeTab} className="space-y-4">
                {filteredRequests.length === 0 ? (
                  <div className="text-center py-12">
                    <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">Nenhum pedido encontrado</p>
                  </div>
                ) : (
                  filteredRequests.map((request) => (
                    <RequestCard
                      key={request.id}
                      request={request}
                      canManage={canManage}
                      onApprove={handleApprove}
                      onReject={openRejectDialog}
                      onEdit={(r) => {
                        setSelectedRequest(r);
                        setEditDialogOpen(true);
                      }}
                    />
                  ))
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Reject Dialog */}
        <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rejeitar Pedido</DialogTitle>
              <DialogDescription>
                {selectedRequest?.source === "family"
                  ? "O solicitante será notificado sobre a rejeição. Forneça um motivo para ajudá-lo a entender a decisão."
                  : "Confirme a rejeição deste pedido."}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="validation_notes">Motivo da Rejeição</Label>
                <Textarea
                  id="validation_notes"
                  placeholder="Explique o motivo da rejeição..."
                  value={validationNotes}
                  onChange={(e) => setValidationNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={() => selectedRequest && handleReject(selectedRequest.id, validationNotes)}
              >
                Confirmar Rejeição
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <EditRequestDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          request={selectedRequest}
          onSuccess={fetchRequests}
        />
      </div>
    </DashboardLayout>
  );
}
