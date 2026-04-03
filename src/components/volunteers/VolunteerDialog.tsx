import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Heart, MapPin, Droplets, AlertTriangle, Check, Loader2, Ban } from "lucide-react";

// Blood type compatibility: key = recipient, values = compatible donor types
const bloodCompatibility: Record<string, string[]> = {
  "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], // Universal recipient
  "AB-": ["A-", "B-", "AB-", "O-"],
  "A+": ["A+", "A-", "O+", "O-"],
  "A-": ["A-", "O-"],
  "B+": ["B+", "B-", "O+", "O-"],
  "B-": ["B-", "O-"],
  "O+": ["O+", "O-"],
  "O-": ["O-"], // Only O- can donate to O-
};

interface VolunteerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: {
    id: string;
    hospital_name: string;
    blood_type: string | null;
    quantity_needed: number;
    urgency: string;
    reason?: string;
  } | null;
  onVolunteered?: () => void;
}

export function VolunteerDialog({ open, onOpenChange, request, onVolunteered }: VolunteerDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState("");
  const [success, setSuccess] = useState(false);
  const [donorBloodType, setDonorBloodType] = useState<string | null>(null);
  const [loadingDonor, setLoadingDonor] = useState(false);

  // Fetch donor blood type when dialog opens
  useEffect(() => {
    if (open && user) {
      const fetchDonorBloodType = async () => {
        setLoadingDonor(true);
        try {
          const { data } = await supabase
            .from("donors")
            .select("blood_type")
            .eq("user_id", user.id)
            .single();
          
          setDonorBloodType(data?.blood_type || null);
        } catch (error) {
          console.error("Error fetching donor blood type:", error);
        } finally {
          setLoadingDonor(false);
        }
      };
      fetchDonorBloodType();
    }
  }, [open, user]);

  // Check blood type compatibility using the full compatibility matrix
  const isCompatible = (() => {
    if (!request?.blood_type || !donorBloodType) return true;
    const compatibleDonors = bloodCompatibility[request.blood_type];
    return compatibleDonors?.includes(donorBloodType) ?? false;
  })();

  const getUrgencyBadge = (urgency: string) => {
    const config: Record<string, { variant: any; label: string; className?: string }> = {
      low: { variant: "outline", label: "Baixa" },
      medium: { variant: "secondary", label: "Média" },
      high: { variant: "destructive", label: "Alta" },
      critical: { variant: "destructive", label: "Crítica", className: "animate-pulse" },
    };
    const { variant, label, className } = config[urgency] || { variant: "default", label: urgency };
    return <Badge variant={variant} className={className}>{label}</Badge>;
  };

  const handleVolunteer = async () => {
    if (!request || !user) return;

    setLoading(true);
    try {
      // First get the donor_id for this user
      const { data: donorData, error: donorError } = await supabase
        .from("donors")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (donorError || !donorData) {
        toast.error("Complete seu perfil de doador primeiro");
        return;
      }

      // Insert volunteer record
      const { error } = await supabase
        .from("request_volunteers")
        .insert({
          request_id: request.id,
          donor_id: donorData.id,
          notes: notes || null,
          status: "available",
        });

      if (error) {
        if (error.code === "23505") {
          toast.error("Você já se voluntariou para este pedido");
        } else {
          throw error;
        }
        return;
      }

      setSuccess(true);
      toast.success("Obrigado! A equipe entrará em contato em breve.");
      onVolunteered?.();

      // Close dialog after showing success
      setTimeout(() => {
        onOpenChange(false);
        setSuccess(false);
        setNotes("");
      }, 2000);
    } catch (error: any) {
      console.error("Error volunteering:", error);
      toast.error("Erro ao registrar disponibilidade");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = (open: boolean) => {
    if (!open) {
      setSuccess(false);
      setNotes("");
    }
    onOpenChange(open);
  };

  if (!request) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            Quero Ajudar
          </DialogTitle>
          <DialogDescription>
            Demonstre sua disponibilidade para este pedido de sangue
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <div className="py-8 text-center space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-success/10 flex items-center justify-center">
              <Check className="h-8 w-8 text-success" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Obrigado!</h3>
              <p className="text-muted-foreground text-sm mt-1">
                Sua disponibilidade foi registrada. A equipe entrará em contato em breve.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Request Info */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {getUrgencyBadge(request.urgency)}
                  </div>
                  <h3 className="font-semibold flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    {request.hospital_name}
                  </h3>
                </div>
                {request.blood_type && (
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary flex items-center gap-1">
                      <Droplets className="h-5 w-5" />
                      {request.blood_type}
                    </div>
                  </div>
                )}
              </div>

              <p className="text-sm text-muted-foreground">
                Quantidade: <strong>{request.quantity_needed}ml</strong>
              </p>

              {request.reason && (
                <p className="text-sm text-muted-foreground italic">
                  "{request.reason}"
                </p>
              )}

              {(request.urgency === "critical" || request.urgency === "high") && (
                <div className="flex items-center gap-2 text-destructive text-sm">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Este é um pedido urgente!</span>
                </div>
              )}

              {/* Donor blood type info */}
              {donorBloodType && (
                <div className="flex items-center justify-between pt-2 border-t">
                  <span className="text-sm text-muted-foreground">Seu tipo sanguíneo:</span>
                  <Badge variant="outline" className="font-semibold">
                    <Droplets className="h-3 w-3 mr-1" />
                    {donorBloodType}
                  </Badge>
                </div>
              )}
            </div>

            {/* Incompatibility warning */}
            {!isCompatible && (
              <Alert variant="destructive">
                <Ban className="h-4 w-4" />
                <AlertDescription>
                  Seu tipo sanguíneo ({donorBloodType}) não é compatível com este pedido ({request.blood_type}). 
                  Você não pode se voluntariar para este pedido.
                </AlertDescription>
              </Alert>
            )}

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Observações (opcional)</Label>
              <Textarea
                id="notes"
                placeholder="Ex: Disponível pela manhã, preciso de transporte..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="resize-none"
                rows={3}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => handleClose(false)}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button
                className="flex-1"
                onClick={handleVolunteer}
                disabled={loading || loadingDonor || !isCompatible}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Registrando...
                  </>
                ) : loadingDonor ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Verificando...
                  </>
                ) : !isCompatible ? (
                  <>
                    <Ban className="h-4 w-4 mr-2" />
                    Tipo incompatível
                  </>
                ) : (
                  <>
                    <Heart className="h-4 w-4 mr-2" />
                    Confirmar
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
