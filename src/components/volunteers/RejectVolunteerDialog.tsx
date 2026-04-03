import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { XCircle } from "lucide-react";

interface RejectVolunteerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  volunteer: {
    id: string;
    donor: {
      profile: {
        full_name: string;
      };
    };
  } | null;
  onSuccess: () => void;
}

const commonReasons = [
  { value: "not_eligible", label: "Não elegível no momento (período entre doações)" },
  { value: "health_condition", label: "Condição de saúde temporária" },
  { value: "blood_type", label: "Tipo sanguíneo não compatível" },
  { value: "enough_donors", label: "Já temos doadores suficientes" },
  { value: "location", label: "Distância muito grande" },
  { value: "other", label: "Outro motivo" },
];

export function RejectVolunteerDialog({
  open,
  onOpenChange,
  volunteer,
  onSuccess,
}: RejectVolunteerDialogProps) {
  const [reason, setReason] = useState("");
  const [customReason, setCustomReason] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!volunteer || !reason) return;

    const rejectionReason = reason === "other" 
      ? customReason 
      : commonReasons.find(r => r.value === reason)?.label || reason;

    setLoading(true);
    try {
      const { error } = await supabase
        .from("request_volunteers")
        .update({
          status: "rejected",
          rejection_reason: rejectionReason,
        })
        .eq("id", volunteer.id);

      if (error) throw error;

      toast.success("Voluntário recusado. Uma notificação será enviada.");
      onOpenChange(false);
      setReason("");
      setCustomReason("");
      onSuccess();
    } catch (error: any) {
      console.error("Error rejecting volunteer:", error);
      toast.error("Erro ao recusar voluntário");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <XCircle className="h-5 w-5" />
            Recusar Voluntário
          </DialogTitle>
          <DialogDescription>
            Indique o motivo da recusa para {volunteer?.donor?.profile?.full_name || "o doador"}. 
            Esta informação será enviada ao doador.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reason">Motivo da Recusa</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um motivo" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {commonReasons.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {reason === "other" && (
            <div className="space-y-2">
              <Label htmlFor="customReason">Especifique o Motivo</Label>
              <Textarea
                id="customReason"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Descreva o motivo da recusa..."
                rows={3}
                required
              />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              variant="destructive" 
              disabled={loading || !reason || (reason === "other" && !customReason.trim())}
            >
              <XCircle className="h-4 w-4 mr-2" />
              {loading ? "Recusando..." : "Confirmar Recusa"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}