import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  Heart, 
  Users, 
  Droplet, 
  Calendar,
  Sparkles,
  TrendingUp,
  Award
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface DonorImpact {
  totalDonations: number;
  livesImpacted: number;
  nextMilestone: number;
  progressToNextMilestone: number;
  daysSinceLastDonation: number | null;
  daysUntilEligible: number | null;
  bloodType: string | null;
  campaignsNotified: number;
}

const MOTIVATIONAL_MESSAGES = [
  "Cada doação pode salvar até 3 vidas. Você é incrível!",
  "Sua generosidade faz a diferença na vida de muitas pessoas.",
  "Heróis não usam capa. Eles doam sangue.",
  "O sangue que você doa é a esperança que outros recebem.",
  "Sua contribuição é um presente de vida.",
];

export function DonorImpactCard() {
  const { user } = useAuth();
  const [impact, setImpact] = useState<DonorImpact | null>(null);
  const [loading, setLoading] = useState(true);
  const [motivationalMessage, setMotivationalMessage] = useState("");

  useEffect(() => {
    if (user) {
      fetchDonorImpact();
      setMotivationalMessage(
        MOTIVATIONAL_MESSAGES[Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)]
      );
    }
  }, [user]);

  const fetchDonorImpact = async () => {
    try {
      // Get donor data
      const { data: donor, error: donorError } = await supabase
        .from("donors")
        .select("*")
        .eq("user_id", user?.id)
        .single();

      if (donorError || !donor) {
        setLoading(false);
        return;
      }

      // Calculate lives impacted (each donation can save up to 3 lives)
      const livesImpacted = donor.total_donations * 3;

      // Calculate milestone progress
      const milestones = [5, 10, 25, 50, 100];
      const nextMilestone = milestones.find(m => m > donor.total_donations) || 100;
      const previousMilestone = milestones.filter(m => m <= donor.total_donations).pop() || 0;
      const progressToNextMilestone = 
        ((donor.total_donations - previousMilestone) / (nextMilestone - previousMilestone)) * 100;

      // Calculate days since last donation
      let daysSinceLastDonation: number | null = null;
      let daysUntilEligible: number | null = null;
      
      if (donor.last_donation_date) {
        const lastDonation = new Date(donor.last_donation_date);
        const now = new Date();
        daysSinceLastDonation = Math.floor((now.getTime() - lastDonation.getTime()) / (1000 * 60 * 60 * 24));
        
        const requiredDays = donor.gender === 'male' ? 90 : 120;
        daysUntilEligible = Math.max(0, requiredDays - daysSinceLastDonation);
      }

      // Count campaigns/notifications the donor was notified about
      const { count: campaignsNotified } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user?.id)
        .eq("type", "urgent");

      setImpact({
        totalDonations: donor.total_donations,
        livesImpacted,
        nextMilestone,
        progressToNextMilestone,
        daysSinceLastDonation,
        daysUntilEligible,
        bloodType: donor.blood_type,
        campaignsNotified: campaignsNotified || 0,
      });
    } catch (error) {
      console.error("Error fetching donor impact:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
        <CardContent className="py-8">
          <div className="flex items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!impact) {
    return (
      <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            Seu Impacto
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">
            Complete seu cadastro como doador para ver seu impacto.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20 overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Seu Impacto na Comunidade
        </CardTitle>
        <CardDescription className="italic">
          "{motivationalMessage}"
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Main Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 rounded-lg bg-background/80">
            <Droplet className="h-8 w-8 mx-auto mb-2 text-primary" />
            <p className="text-3xl font-bold">{impact.totalDonations}</p>
            <p className="text-xs text-muted-foreground">Doações realizadas</p>
          </div>
          <div className="text-center p-4 rounded-lg bg-background/80">
            <Users className="h-8 w-8 mx-auto mb-2 text-rose-500" />
            <p className="text-3xl font-bold text-rose-600">{impact.livesImpacted}</p>
            <p className="text-xs text-muted-foreground">Vidas impactadas</p>
          </div>
          <div className="text-center p-4 rounded-lg bg-background/80">
            <Heart className="h-8 w-8 mx-auto mb-2 text-pink-500" />
            <p className="text-3xl font-bold">{impact.bloodType || "-"}</p>
            <p className="text-xs text-muted-foreground">Seu tipo sanguíneo</p>
          </div>
          <div className="text-center p-4 rounded-lg bg-background/80">
            <Award className="h-8 w-8 mx-auto mb-2 text-amber-500" />
            <p className="text-3xl font-bold">{impact.campaignsNotified}</p>
            <p className="text-xs text-muted-foreground">Campanhas notificadas</p>
          </div>
        </div>

        {/* Progress to Next Milestone */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              Próximo marco: {impact.nextMilestone} doações
            </span>
            <span className="font-medium">{impact.totalDonations}/{impact.nextMilestone}</span>
          </div>
          <Progress value={impact.progressToNextMilestone} className="h-2" />
          <p className="text-xs text-muted-foreground text-center">
            Faltam {impact.nextMilestone - impact.totalDonations} doações para sua próxima conquista!
          </p>
        </div>

        {/* Eligibility Status */}
        <div className={`rounded-lg p-4 ${impact.daysUntilEligible === 0 || impact.daysUntilEligible === null ? 'bg-green-500/10 border border-green-500/30' : 'bg-muted/50'}`}>
          <div className="flex items-center gap-3">
            <Calendar className={`h-5 w-5 ${impact.daysUntilEligible === 0 || impact.daysUntilEligible === null ? 'text-green-600' : 'text-muted-foreground'}`} />
            <div>
              {impact.daysUntilEligible === 0 || impact.daysUntilEligible === null ? (
                <>
                  <p className="font-medium text-green-600">Você pode doar agora!</p>
                  <p className="text-xs text-muted-foreground">
                    Agende sua próxima doação e continue salvando vidas.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-medium">
                    {impact.daysUntilEligible} dias até poder doar novamente
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Última doação há {impact.daysSinceLastDonation} dias. Aguarde o período de recuperação.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Thank You Message */}
        <div className="text-center pt-2">
          <p className="text-sm text-muted-foreground">
            Obrigado por fazer parte da nossa comunidade de doadores. 
            <span className="font-medium text-foreground"> Você é um herói!</span> ❤️
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
