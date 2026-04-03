import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, Calendar, MapPin, Target, Heart, CheckCircle2, Loader2, Users } from "lucide-react";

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
  participant_count?: number;
}

interface ParticipateDialogProps {
  campaign: Campaign;
}

export function ParticipateDialog({ campaign }: ParticipateDialogProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasParticipated, setHasParticipated] = useState(false);
  const [participantCount, setParticipantCount] = useState(campaign.participant_count || 0);

  useEffect(() => {
    if (open && user) {
      checkExistingParticipation();
    }
  }, [open, user]);

  const checkExistingParticipation = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from("campaign_participants")
      .select("id")
      .eq("campaign_id", campaign.id)
      .eq("user_id", user.id)
      .maybeSingle();
    
    if (data) {
      setHasParticipated(true);
    }
  };

  const handleParticipate = async () => {
    if (!user) {
      // Redirect to auth with campaign info
      navigate(`/auth?redirect=/campaigns&campaign_id=${campaign.id}`);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from("campaign_participants")
        .insert({
          campaign_id: campaign.id,
          user_id: user.id,
          status: "interested",
        });

      if (error) {
        if (error.code === "23505") {
          toast.info("Você já está participando desta campanha!");
          setHasParticipated(true);
        } else {
          throw error;
        }
      } else {
        toast.success("Interesse registrado com sucesso!");
        setHasParticipated(true);
        setParticipantCount((prev) => prev + 1);
      }
    } catch (error) {
      console.error("Error registering participation:", error);
      toast.error("Erro ao registrar participação");
    } finally {
      setLoading(false);
    }
  };

  const progress = Math.min((campaign.current_quantity / campaign.goal_quantity) * 100, 100);
  const daysLeft = Math.ceil(
    (new Date(campaign.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  const bloodTypeText = campaign.blood_type || "Todos os tipos";

  const handleOpenChange = (newOpen: boolean) => {
    if (!user && newOpen) {
      navigate(`/auth?redirect=/campaigns&campaign_id=${campaign.id}`);
      return;
    }
    setOpen(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="flex-1" variant="outline">
          <TrendingUp className="mr-2 h-4 w-4" />
          Participar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">{campaign.title}</DialogTitle>
          <DialogDescription>{campaign.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Campaign Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-muted/50 rounded-lg p-3 text-center">
              <Target className="h-5 w-5 mx-auto mb-1 text-primary" />
              <p className="text-sm font-medium">{bloodTypeText}</p>
              <p className="text-xs text-muted-foreground">Tipo Sanguíneo</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3 text-center">
              <Calendar className="h-5 w-5 mx-auto mb-1 text-primary" />
              <p className="text-sm font-medium">{daysLeft > 0 ? daysLeft : 0}</p>
              <p className="text-xs text-muted-foreground">Dias Restantes</p>
            </div>
            <div className="bg-muted/50 rounded-lg p-3 text-center">
              <Users className="h-5 w-5 mx-auto mb-1 text-primary" />
              <p className="text-sm font-medium">{participantCount}</p>
              <p className="text-xs text-muted-foreground">Interessados</p>
            </div>
          </div>

          {/* Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progresso da Campanha</span>
              <span className="font-medium">{progress.toFixed(0)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {campaign.current_quantity}ml de {campaign.goal_quantity}ml arrecadados
            </p>
          </div>

          {campaign.location && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>{campaign.location}</span>
            </div>
          )}

          {/* Participation Button */}
          {hasParticipated ? (
            <div className="bg-primary/10 rounded-lg p-4 text-center">
              <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-primary" />
              <p className="font-medium text-primary">Você está participando!</p>
              <p className="text-sm text-muted-foreground mt-1">
                Entraremos em contato para agendar sua doação.
              </p>
            </div>
          ) : (
            <Button
              onClick={handleParticipate}
              disabled={loading}
              className="w-full"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Registrando...
                </>
              ) : (
                <>
                  <Heart className="mr-2 h-4 w-4" />
                  Confirmar Participação
                </>
              )}
            </Button>
          )}

          <p className="text-xs text-center text-muted-foreground">
            Ao participar, você manifesta interesse em doar sangue nesta campanha.
            Nossa equipe entrará em contato para agendar sua doação.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
