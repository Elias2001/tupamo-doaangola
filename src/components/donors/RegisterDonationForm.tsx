import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useUserOrganization } from "@/hooks/useOrganizations";
import { Building2, AlertCircle, Link2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface HospitalRequest {
  id: string;
  hospital_name: string;
  blood_type: string;
  quantity_needed: number;
  urgency: string;
  status: string;
  patient_name: string | null;
  created_at: string;
}

interface RegisterDonationFormProps {
  onSuccess: () => void;
}

export function RegisterDonationForm({ onSuccess }: RegisterDonationFormProps) {
  const [donors, setDonors] = useState<any[]>([]);
  const [requests, setRequests] = useState<HospitalRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    donor_id: "",
    request_id: "",
    blood_type: "",
    units_collected: "1",
    collection_location: "",
    blood_pressure: "",
    hemoglobin: "",
    weight: "",
    temperature: "",
    post_donation_notes: "",
  });

  const { data: userOrganization, isLoading: orgLoading } = useUserOrganization();

  useEffect(() => {
    fetchDonors();
    fetchActiveRequests();
  }, []);

  // Pre-fill collection location with user's organization
  useEffect(() => {
    if (userOrganization?.organization?.name && !formData.collection_location && !formData.request_id) {
      setFormData(prev => ({
        ...prev,
        collection_location: userOrganization.organization.name
      }));
    }
  }, [userOrganization]);

  const fetchDonors = async () => {
    try {
      const { data, error } = await supabase
        .from("donors")
        .select(`
          id,
          blood_type,
          is_eligible,
          profiles:user_id (
            full_name,
            email
          )
        `)
        .eq("is_eligible", true)
        .order("profiles(full_name)");

      if (error) throw error;
      setDonors(data || []);
    } catch (error) {
      console.error("Error fetching donors:", error);
      toast.error("Erro ao carregar doadores");
    }
  };

  const fetchActiveRequests = async () => {
    try {
      const { data, error } = await supabase
        .from("hospital_requests")
        .select("id, hospital_name, blood_type, quantity_needed, urgency, status, patient_name, created_at")
        .in("status", ["pending", "approved", "in_progress"])
        .order("urgency", { ascending: true })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error("Error fetching requests:", error);
    }
  };

  const handleRequestChange = (requestId: string) => {
    if (requestId === "none") {
      setFormData(prev => ({
        ...prev,
        request_id: "",
        collection_location: userOrganization?.organization?.name || "",
      }));
      return;
    }

    const selectedRequest = requests.find(r => r.id === requestId);
    if (selectedRequest) {
      setFormData(prev => ({
        ...prev,
        request_id: requestId,
        blood_type: selectedRequest.blood_type || prev.blood_type,
        collection_location: selectedRequest.hospital_name,
      }));
    }
  };

  const getUrgencyBadge = (urgency: string) => {
    switch (urgency) {
      case "critical":
        return <Badge variant="destructive" className="ml-2">Crítico</Badge>;
      case "high":
        return <Badge className="ml-2 bg-warning text-warning-foreground">Alta</Badge>;
      case "medium":
        return <Badge variant="secondary" className="ml-2">Média</Badge>;
      default:
        return <Badge variant="outline" className="ml-2">Baixa</Badge>;
    }
  };

  const handleDonorChange = (donorId: string) => {
    const selectedDonor = donors.find(d => d.id === donorId);
    setFormData({
      ...formData,
      donor_id: donorId,
      blood_type: selectedDonor?.blood_type || "",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Get donor information for validation
      const { data: donor, error: donorError } = await supabase
        .from("donors")
        .select("*")
        .eq("id", formData.donor_id)
        .single();

      if (donorError) throw donorError;

      // Validate eligibility
      if (!donor.is_eligible) {
        toast.error("Este doador não está elegível para doar no momento");
        setLoading(false);
        return;
      }

      // Create donation record with organization and request link
      const { data: donation, error: donationError } = await supabase
        .from("donations")
        .insert({
          donor_id: formData.donor_id,
          request_id: formData.request_id || null,
          scheduled_date: new Date().toISOString(),
          location: formData.collection_location || userOrganization?.organization?.name || "Local não especificado",
          status: "completed" as any,
          notes: `Pressão: ${formData.blood_pressure} | Hemoglobina: ${formData.hemoglobin}g/dL | Peso: ${formData.weight}kg | Temperatura: ${formData.temperature}°C | Observações: ${formData.post_donation_notes}`,
          organization_id: userOrganization?.organization_id || null,
        })
        .select()
        .single();

      if (donationError) throw donationError;

      // Create tracking record automatically
      const { error: trackingError } = await supabase
        .from("donation_tracking")
        .insert([{
          donation_id: donation.id,
          status: "collection_complete" as any,
          current_location: formData.collection_location,
          notes: "Doação coletada com sucesso",
        }]);

      if (trackingError) console.error("Error creating tracking:", trackingError);

      // Update donor statistics
      await supabase
        .from("donors")
        .update({
          total_donations: donor.total_donations + 1,
          last_donation_date: new Date().toISOString().split("T")[0],
        })
        .eq("id", formData.donor_id);

      // Add to blood stock automatically (450ml per donation) with organization
      const { error: stockError } = await supabase
        .from("blood_stock")
        .insert([{
          blood_type: formData.blood_type as any,
          quantity_ml: 450 * parseInt(formData.units_collected),
          location: formData.collection_location || userOrganization?.organization?.name || "Local não especificado",
          donor_id: formData.donor_id,
          expiry_date: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000).toISOString().split("T")[0], // 35 days
          status: "available" as any,
          notes: `Doação registrada - Ref: ${donation.id}`,
          organization_id: userOrganization?.organization_id || null,
        }]);

      if (stockError) console.error("Error adding to stock:", stockError);

      toast.success("Doação registrada com sucesso! Estoque atualizado.");
      onSuccess();
      
      // Reset form
      setFormData({
        donor_id: "",
        request_id: "",
        blood_type: "",
        units_collected: "1",
        collection_location: "",
        blood_pressure: "",
        hemoglobin: "",
        weight: "",
        temperature: "",
        post_donation_notes: "",
      });
    } catch (error: any) {
      console.error("Error registering donation:", error);
      toast.error("Erro ao registrar doação: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      donor_id: "",
      request_id: "",
      blood_type: "",
      units_collected: "1",
      collection_location: "",
      blood_pressure: "",
      hemoglobin: "",
      weight: "",
      temperature: "",
      post_donation_notes: "",
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Registrar Doação</span>
          {userOrganization?.organization && (
            <div className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
              <Building2 className="h-4 w-4" />
              {userOrganization.organization.name}
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!orgLoading && !userOrganization && (
          <Alert className="mb-6" variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Você não está associado a nenhuma organização. Contacte o administrador para ser adicionado.
            </AlertDescription>
          </Alert>
        )}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Request Linkage Section */}
          {requests.length > 0 && (
            <div className="space-y-2 p-4 border rounded-lg bg-muted/30">
              <Label className="flex items-center gap-2">
                <Link2 className="h-4 w-4" />
                Vincular a Pedido Hospitalar (Opcional)
              </Label>
              <Select value={formData.request_id || "none"} onValueChange={handleRequestChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um pedido para vincular" />
                </SelectTrigger>
                <SelectContent className="bg-popover max-h-[300px]">
                  <SelectItem value="none">Sem vínculo a pedido</SelectItem>
                  {requests.map((request) => (
                    <SelectItem key={request.id} value={request.id}>
                      <div className="flex items-center">
                        <span>{request.hospital_name} - {request.blood_type}</span>
                        {getUrgencyBadge(request.urgency)}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formData.request_id && (
                <p className="text-sm text-muted-foreground">
                  A doação será vinculada a este pedido para rastreabilidade completa.
                </p>
              )}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="donor">Doador</Label>
              <Select value={formData.donor_id} onValueChange={handleDonorChange} required>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o doador" />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  {donors.map((donor) => (
                    <SelectItem key={donor.id} value={donor.id}>
                      {donor.profiles?.full_name} - {donor.blood_type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="blood_type">Tipo Sanguíneo</Label>
              <Select value={formData.blood_type} onValueChange={(value) => setFormData({ ...formData, blood_type: value })} required>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="units_collected">Unidades Coletadas</Label>
              <Input
                id="units_collected"
                type="number"
                min="1"
                value={formData.units_collected}
                onChange={(e) => setFormData({ ...formData, units_collected: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="collection_location">Local de Coleta</Label>
              <Input
                id="collection_location"
                placeholder="Ex: Centro de Coleta Norte"
                value={formData.collection_location}
                onChange={(e) => setFormData({ ...formData, collection_location: e.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-4">Verificações Pré-Doação</h3>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="blood_pressure">Pressão Arterial</Label>
                <Input
                  id="blood_pressure"
                  placeholder="120/80"
                  value={formData.blood_pressure}
                  onChange={(e) => setFormData({ ...formData, blood_pressure: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="hemoglobin">Hemoglobina</Label>
                <Input
                  id="hemoglobin"
                  placeholder="13.5"
                  type="number"
                  step="0.1"
                  value={formData.hemoglobin}
                  onChange={(e) => setFormData({ ...formData, hemoglobin: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="weight">Peso (kg)</Label>
                <Input
                  id="weight"
                  placeholder="70"
                  type="number"
                  step="0.1"
                  value={formData.weight}
                  onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="temperature">Temperatura (°C)</Label>
                <Input
                  id="temperature"
                  placeholder="36.5"
                  type="number"
                  step="0.1"
                  value={formData.temperature}
                  onChange={(e) => setFormData({ ...formData, temperature: e.target.value })}
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="post_donation_notes">Observações Pós-Doação</Label>
            <Textarea
              id="post_donation_notes"
              placeholder="Observações sobre a doação..."
              value={formData.post_donation_notes}
              onChange={(e) => setFormData({ ...formData, post_donation_notes: e.target.value })}
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading} className="bg-destructive hover:bg-destructive/90">
              {loading ? "Registrando..." : "Registrar Doação"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
