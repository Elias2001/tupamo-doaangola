import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useUserOrganization } from "@/hooks/useUserOrganization";

interface EditRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: any;
  onSuccess: () => void;
}

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function EditRequestDialog({ open, onOpenChange, request, onSuccess }: EditRequestDialogProps) {
  const [loading, setLoading] = useState(false);
  const { userOrganization } = useUserOrganization();
  const [formData, setFormData] = useState<{
    hospital_name: string;
    blood_type: "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-";
    quantity_needed: number;
    urgency: "low" | "medium" | "high" | "critical";
    required_by: string;
    reason: string;
    status: "pending" | "approved" | "completed" | "cancelled";
    organization_id: string | null;
  }>({
    hospital_name: "",
    blood_type: "A+",
    quantity_needed: 1,
    urgency: "medium",
    required_by: "",
    reason: "",
    status: "pending",
    organization_id: null,
  });

  useEffect(() => {
    if (request) {
      setFormData({
        hospital_name: request.hospital_name || "",
        blood_type: request.blood_type || "",
        quantity_needed: request.quantity_needed || 1,
        urgency: request.urgency || "medium",
        required_by: request.required_by?.split("T")[0] || "",
        reason: request.reason || "",
        status: request.status || "pending",
        organization_id: request.organization_id || userOrganization?.organization_id || null,
      });
    }
  }, [request, userOrganization]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from("hospital_requests")
        .update(formData)
        .eq("id", request.id);

      if (error) throw error;

      toast.success("Pedido atualizado com sucesso!");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating request:", error);
      toast.error("Erro ao atualizar pedido: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Editar Pedido</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="hospital">Hospital</Label>
              <Input
                id="hospital"
                value={formData.hospital_name}
                onChange={(e) => setFormData({ ...formData, hospital_name: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="blood_type">Tipo Sanguíneo</Label>
              <Select value={formData.blood_type} onValueChange={(value) => setFormData({ ...formData, blood_type: value as "A+" | "A-" | "B+" | "B-" | "AB+" | "AB-" | "O+" | "O-" })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BLOOD_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="quantity">Quantidade (unidades)</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                value={formData.quantity_needed}
                onChange={(e) => setFormData({ ...formData, quantity_needed: parseInt(e.target.value) })}
                required
              />
            </div>

            <div>
              <Label htmlFor="urgency">Urgência</Label>
              <Select value={formData.urgency} onValueChange={(value) => setFormData({ ...formData, urgency: value as "low" | "medium" | "high" | "critical" })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Baixa</SelectItem>
                  <SelectItem value="medium">Média</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                  <SelectItem value="critical">Crítica</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="required_by">Necessário até</Label>
              <Input
                id="required_by"
                type="date"
                value={formData.required_by}
                onChange={(e) => setFormData({ ...formData, required_by: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value as "pending" | "approved" | "completed" | "cancelled" })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="approved">Aprovado</SelectItem>
                  <SelectItem value="completed">Concluído</SelectItem>
                  <SelectItem value="cancelled">Rejeitado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="reason">Motivo</Label>
            <Textarea
              id="reason"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
