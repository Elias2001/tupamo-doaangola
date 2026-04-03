import { useState, useEffect } from "react";
import { useRoles } from "@/hooks/useRoles";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useStockMovements } from "@/hooks/useStockMovements";
import { useStockThresholds } from "@/hooks/useStockThresholds";
import { EditStockDialog } from "@/components/stock/EditStockDialog";
import { DeleteStockDialog } from "@/components/stock/DeleteStockDialog";
import { StockSummaryCards } from "@/components/stock/StockSummaryCards";
import { StockMovementsHistory } from "@/components/stock/StockMovementsHistory";
import { StockStatisticsCards } from "@/components/stock/StockStatisticsCards";
import { StockThresholdSettings } from "@/components/stock/StockThresholdSettings";
import { StockByOrganization } from "@/components/stock/StockByOrganization";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Search, Package, Building2, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from "recharts";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const BLOOD_TYPE_COLORS: Record<string, string> = {
  "A+": "#ef4444", "A-": "#dc2626", "B+": "#3b82f6", "B-": "#2563eb",
  "AB+": "#8b5cf6", "AB-": "#7c3aed", "O+": "#10b981", "O-": "#059669",
};

interface BloodStock {
  id: string;
  blood_type: string;
  quantity_ml: number;
  location: string;
  expiry_date: string;
  status: string;
  notes?: string;
  created_at: string;
  organization_id?: string;
  donor_id?: string;
}

interface Organization {
  id: string;
  name: string;
}

export default function Stock() {
  const [stockItems, setStockItems] = useState<BloodStock[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedStock, setSelectedStock] = useState<any>(null);
  const [autoExpiring, setAutoExpiring] = useState(false);
  const [formData, setFormData] = useState({
    blood_type: "A+",
    quantity_ml: "",
    location: "",
    expiry_date: "",
    notes: "",
  });

  const { canManage, isAdmin, loading: rolesLoading } = useRoles();
  const { userOrganization, isLoading: orgLoading } = useUserOrganization();
  
  const orgId = isAdmin ? null : userOrganization?.organization_id;
  const { data: movements = [], isLoading: movementsLoading } = useStockMovements(orgId);
  const { getThreshold, upsertThreshold } = useStockThresholds(userOrganization?.organization_id);

  useEffect(() => {
    if (userOrganization?.organization_name && !formData.location) {
      setFormData(prev => ({ ...prev, location: userOrganization.organization_name }));
    }
  }, [userOrganization]);

  useEffect(() => {
    if (!rolesLoading && !orgLoading) {
      fetchStockData();
      if (isAdmin) fetchOrganizations();
    }

    const channel = supabase
      .channel("stock-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "blood_stock" }, () => {
        if (!rolesLoading && !orgLoading) fetchStockData();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [rolesLoading, orgLoading, userOrganization?.organization_id]);

  const fetchStockData = async () => {
    try {
      let query = supabase.from("blood_stock").select("*").order("created_at", { ascending: false });
      if (!isAdmin && userOrganization?.organization_id) {
        query = query.eq("organization_id", userOrganization.organization_id);
      }
      const { data, error } = await query;
      if (error) throw error;
      setStockItems(data || []);
    } catch (error) {
      console.error("Error fetching stock:", error);
      toast.error("Erro ao carregar estoque");
    } finally {
      setLoading(false);
    }
  };

  const fetchOrganizations = async () => {
    const { data } = await supabase.from("organizations").select("id, name").eq("is_active", true);
    setOrganizations(data || []);
  };

  const handleAutoExpire = async () => {
    setAutoExpiring(true);
    try {
      const { data, error } = await supabase.rpc("auto_expire_stock");
      if (error) throw error;
      const count = data as number;
      if (count > 0) {
        toast.success(`${count} bolsa(s) marcada(s) como expirada(s)`);
        fetchStockData();
      } else {
        toast.info("Nenhuma bolsa expirada encontrada");
      }
    } catch (error: any) {
      toast.error("Erro: " + error.message);
    } finally {
      setAutoExpiring(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) { toast.error("Sem permissão"); return; }
    try {
      const { error } = await supabase.from("blood_stock").insert({
        blood_type: formData.blood_type as any,
        quantity_ml: parseInt(formData.quantity_ml),
        location: formData.location,
        expiry_date: formData.expiry_date,
        status: 'available' as any,
        notes: formData.notes || null,
        organization_id: userOrganization?.organization_id || null,
      });
      if (error) throw error;
      toast.success("Estoque adicionado com sucesso!");
      setIsDialogOpen(false);
      setFormData({
        blood_type: "A+", quantity_ml: "", location: userOrganization?.organization_name || "",
        expiry_date: "", notes: "",
      });
      await fetchStockData();
    } catch (error) {
      console.error("Error adding stock:", error);
      toast.error("Erro ao adicionar estoque");
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    if (!canManage) return;
    try {
      const { error } = await supabase.from("blood_stock").update({ status: newStatus as any }).eq("id", id);
      if (error) throw error;
      toast.success("Status atualizado!");
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Erro ao atualizar status");
    }
  };

  // Calculations
  const availableItems = stockItems.filter(i => i.status === "available");
  const totalStockMl = availableItems.reduce((s, i) => s + i.quantity_ml, 0);
  
  const now = new Date();
  const in7Days = new Date();
  in7Days.setDate(in7Days.getDate() + 7);
  
  const expiringCount = availableItems.filter(i => {
    const exp = new Date(i.expiry_date);
    return exp >= now && exp <= in7Days;
  }).length;
  
  const expiredCount = stockItems.filter(i => i.status === "expired").length;

  const stockSummary = BLOOD_TYPES.map(type => {
    const available = availableItems.filter(i => i.blood_type === type).reduce((s, i) => s + i.quantity_ml, 0);
    return { blood_type: type, quantity_ml: available, quantity_liters: (available / 1000).toFixed(1) };
  });

  const lowStockCount = stockSummary.filter(s => {
    const threshold = getThreshold(s.blood_type);
    return s.quantity_ml < threshold && s.quantity_ml > 0;
  }).length + stockSummary.filter(s => s.quantity_ml === 0).length;

  const filteredItems = stockItems.filter(item => {
    const matchesSearch = item.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || item.blood_type === filterType;
    const matchesStatus = filterStatus === "all" || item.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      available: "Disponível", reserved: "Reservado", expired: "Expirado", used: "Usado",
    };
    return labels[status] || status;
  };

  const getStatusVariant = (status: string): any => {
    const variants: Record<string, string> = {
      available: "default", reserved: "secondary", expired: "destructive", used: "outline",
    };
    return variants[status] || "default";
  };

  const isExpiringSoon = (expiryDate: string) => {
    const exp = new Date(expiryDate);
    return exp >= now && exp <= in7Days;
  };

  if (loading || rolesLoading || orgLoading) {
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
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold">Gestão de Estoque</h1>
              {userOrganization && !isAdmin && (
                <Badge variant="outline" className="hidden sm:flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {userOrganization.organization_name}
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground text-sm">
              {isAdmin ? "Controle o estoque de sangue de todas as organizações" : "Controle o estoque de sangue da sua organização"}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {canManage && (
              <Button variant="outline" size="sm" onClick={handleAutoExpire} disabled={autoExpiring}>
                <RefreshCw className={`mr-2 h-4 w-4 ${autoExpiring ? "animate-spin" : ""}`} />
                Verificar Expirados
              </Button>
            )}
            {canManage && (
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm"><Plus className="mr-2 h-4 w-4" />Adicionar</Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader><DialogTitle>Adicionar ao Estoque</DialogTitle></DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <Label>Tipo Sanguíneo</Label>
                      <Select value={formData.blood_type} onValueChange={v => setFormData({ ...formData, blood_type: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {BLOOD_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Quantidade (ml)</Label>
                      <Input type="number" value={formData.quantity_ml} onChange={e => setFormData({ ...formData, quantity_ml: e.target.value })} placeholder="450" required min="1" />
                    </div>
                    <div>
                      <Label>Localização</Label>
                      <Input value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} placeholder="Hospital Central de Luanda" required />
                    </div>
                    <div>
                      <Label>Data de Validade</Label>
                      <Input type="date" value={formData.expiry_date} onChange={e => setFormData({ ...formData, expiry_date: e.target.value })} required min={new Date().toISOString().split("T")[0]} />
                    </div>
                    <div>
                      <Label>Observações (opcional)</Label>
                      <Input value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} placeholder="Informações adicionais" />
                    </div>
                    <Button type="submit" className="w-full">Adicionar</Button>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <StockSummaryCards
          totalStockMl={totalStockMl}
          lowStockCount={lowStockCount}
          expiringCount={expiringCount}
          expiredCount={expiredCount}
          typesAvailable={stockSummary.filter(s => s.quantity_ml > 0).length}
          totalTypes={BLOOD_TYPES.length}
        />

        {stockItems.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center space-y-4">
                <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                  <Package className="h-8 w-8 text-muted-foreground" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Nenhum estoque registrado</h3>
                  <p className="text-muted-foreground text-sm mt-1">Comece adicionando o primeiro registro de estoque.</p>
                </div>
                {canManage && (
                  <Button onClick={() => setIsDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />Adicionar Primeiro Estoque
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="overview">Visão Geral</TabsTrigger>
              <TabsTrigger value="items">Itens ({filteredItems.length})</TabsTrigger>
              <TabsTrigger value="movements">Movimentações</TabsTrigger>
              <TabsTrigger value="statistics">Estatísticas</TabsTrigger>
              {canManage && <TabsTrigger value="settings">Configurações</TabsTrigger>}
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-4">
              {/* Chart */}
              <Card>
                <CardHeader><CardTitle>Estoque por Tipo Sanguíneo</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={stockSummary}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="blood_type" />
                      <YAxis label={{ value: "Litros", angle: -90, position: "insideLeft" }} />
                      <Tooltip formatter={(value: any) => [`${value}L`, "Quantidade"]} />
                      <Legend />
                      <Bar dataKey="quantity_liters" name="Quantidade (L)">
                        {stockSummary.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={BLOOD_TYPE_COLORS[entry.blood_type]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Org Summary (admin only) */}
              {isAdmin && organizations.length > 0 && (
                <StockByOrganization stockItems={stockItems} organizations={organizations} />
              )}

              {/* Expiring Soon Alert */}
              {expiringCount > 0 && (
                <Card className="border-orange-500">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-orange-600">⚠️ Bolsas Expirando em 7 Dias</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {availableItems.filter(i => isExpiringSoon(i.expiry_date)).map(item => (
                        <div key={item.id} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="font-mono">{item.blood_type}</Badge>
                            <span>{item.quantity_ml}ml</span>
                            <span className="text-muted-foreground">• {item.location}</span>
                          </div>
                          <span className="text-orange-600 font-medium">
                            {new Date(item.expiry_date).toLocaleDateString("pt-AO")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Items Tab */}
            <TabsContent value="items" className="space-y-4">
              <Card>
                <CardHeader><CardTitle>Itens do Estoque</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <div className="flex-1 relative">
                      <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="Buscar por localização..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-8" />
                    </div>
                    <div className="flex gap-2 flex-col sm:flex-row">
                      <Select value={filterType} onValueChange={setFilterType}>
                        <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Tipo" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos os tipos</SelectItem>
                          {BLOOD_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Select value={filterStatus} onValueChange={setFilterStatus}>
                        <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Status" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos</SelectItem>
                          <SelectItem value="available">Disponível</SelectItem>
                          <SelectItem value="reserved">Reservado</SelectItem>
                          <SelectItem value="expired">Expirado</SelectItem>
                          <SelectItem value="used">Usado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {filteredItems.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">Nenhum item encontrado</div>
                    ) : (
                      filteredItems.map(item => (
                        <div key={item.id} className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors gap-3 ${isExpiringSoon(item.expiry_date) && item.status === "available" ? "border-orange-400 bg-orange-50/50 dark:bg-orange-950/10" : ""}`}>
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-xs shrink-0" style={{ backgroundColor: BLOOD_TYPE_COLORS[item.blood_type] }}>
                              {item.blood_type}
                            </div>
                            <div>
                              <div className="font-medium">{item.location}</div>
                              <div className="text-sm text-muted-foreground">
                                {item.quantity_ml}ml • Validade: {new Date(item.expiry_date).toLocaleDateString("pt-AO")}
                                {isExpiringSoon(item.expiry_date) && item.status === "available" && (
                                  <span className="text-orange-600 ml-1 font-medium">⚠️ Expirando</span>
                                )}
                              </div>
                              {item.notes && <div className="text-xs text-muted-foreground mt-1">{item.notes}</div>}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap justify-end">
                            <Badge variant={getStatusVariant(item.status)}>{getStatusLabel(item.status)}</Badge>
                            {canManage && item.status === "available" && (
                              <Select value={item.status} onValueChange={v => handleStatusChange(item.id, v)}>
                                <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="available">Disponível</SelectItem>
                                  <SelectItem value="reserved">Reservar</SelectItem>
                                  <SelectItem value="used">Usado</SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                            {canManage && (
                              <div className="flex gap-1">
                                <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => { setSelectedStock(item); setEditDialogOpen(true); }}>Editar</Button>
                                {isAdmin && (
                                  <Button size="sm" variant="destructive" className="h-8 text-xs" onClick={() => { setSelectedStock(item); setDeleteDialogOpen(true); }}>Apagar</Button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Movements Tab */}
            <TabsContent value="movements">
              <StockMovementsHistory movements={movements} isLoading={movementsLoading} />
            </TabsContent>

            {/* Statistics Tab */}
            <TabsContent value="statistics" className="space-y-4">
              <StockStatisticsCards stockItems={stockItems} movements={movements} getThreshold={getThreshold} />
            </TabsContent>

            {/* Settings Tab */}
            {canManage && (
              <TabsContent value="settings">
                <StockThresholdSettings getThreshold={getThreshold} onSave={upsertThreshold} />
              </TabsContent>
            )}
          </Tabs>
        )}
      </div>

      <EditStockDialog open={editDialogOpen} onOpenChange={setEditDialogOpen} stock={selectedStock} onSuccess={fetchStockData} />
      <DeleteStockDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen} stock={selectedStock} onSuccess={fetchStockData} />
    </DashboardLayout>
  );
}
