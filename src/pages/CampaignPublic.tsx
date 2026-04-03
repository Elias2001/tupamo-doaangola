import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Helmet } from "react-helmet-async";
import { ShareCampaignButtons } from "@/components/campaigns/ShareCampaignButtons";
import { Calendar, MapPin, Target, Heart, Users, ArrowRight, Loader2 } from "lucide-react";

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
}

export default function CampaignPublic() {
  const { id } = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      fetchCampaign();
    }
  }, [id]);

  const fetchCampaign = async () => {
    try {
      const { data, error } = await supabase
        .from("campaigns")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      setCampaign(data);
    } catch (error: any) {
      console.error("Error fetching campaign:", error);
      setError("Campanha não encontrada");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PublicLayout>
    );
  }

  if (error || !campaign) {
    return (
      <PublicLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
          <h1 className="text-2xl font-bold mb-4">Campanha não encontrada</h1>
          <p className="text-muted-foreground mb-6">
            A campanha que você está procurando não existe ou foi removida.
          </p>
          <Button asChild>
            <Link to="/auth">Entrar no DoaAngola</Link>
          </Button>
        </div>
      </PublicLayout>
    );
  }

  const progress = Math.min((campaign.current_quantity / campaign.goal_quantity) * 100, 100);
  const daysLeft = Math.ceil(
    (new Date(campaign.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  const isActive = campaign.status === "active" && daysLeft > 0;

  const bloodTypeText = campaign.blood_type || "Todos os tipos";
  const metaDescription = `Campanha de doação de sangue: ${campaign.title}. ${campaign.description.substring(0, 150)}...`;

  return (
    <PublicLayout>
      <Helmet>
        <title>{campaign.title} | DoaAngola</title>
        <meta name="description" content={metaDescription} />
        <meta property="og:title" content={campaign.title} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="/pwa-512x512.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={campaign.title} />
        <meta name="twitter:description" content={metaDescription} />
      </Helmet>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-4">
          <Badge variant={isActive ? "default" : "secondary"} className="mb-2">
            {isActive ? "Campanha Ativa" : "Campanha Encerrada"}
          </Badge>
          <h1 className="text-3xl md:text-4xl font-bold">{campaign.title}</h1>
          <p className="text-lg text-muted-foreground">{campaign.description}</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4 text-center">
              <Target className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold">{bloodTypeText}</p>
              <p className="text-xs text-muted-foreground">Tipo Sanguíneo</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4 text-center">
              <Heart className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold">{progress.toFixed(0)}%</p>
              <p className="text-xs text-muted-foreground">Progresso</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4 text-center">
              <Calendar className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold">{daysLeft > 0 ? daysLeft : 0}</p>
              <p className="text-xs text-muted-foreground">Dias Restantes</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-4 text-center">
              <Users className="h-6 w-6 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold">
                {Math.floor(campaign.current_quantity / 450)}
              </p>
              <p className="text-xs text-muted-foreground">Doações</p>
            </CardContent>
          </Card>
        </div>

        {/* Progress */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Meta da Campanha</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>{campaign.current_quantity}ml arrecadados</span>
                <span className="font-medium">{campaign.goal_quantity}ml meta</span>
              </div>
              <Progress value={progress} className="h-3" />
            </div>

            {campaign.location && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>{campaign.location}</span>
              </div>
            )}

            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>
                {new Date(campaign.start_date).toLocaleDateString("pt-AO")} -{" "}
                {new Date(campaign.end_date).toLocaleDateString("pt-AO")}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Button asChild size="lg" className="flex-1" disabled={!isActive}>
            <Link to={`/auth?redirect=/campaigns&campaign_id=${campaign.id}`}>
              <Heart className="mr-2 h-5 w-5" />
              Quero Participar
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
          
          <ShareCampaignButtons campaign={campaign} />
        </div>

        {/* Info */}
        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <div className="text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                Cada doação de sangue pode salvar até <strong>3 vidas</strong>.
              </p>
              <p className="text-sm text-muted-foreground">
                Junte-se a milhares de doadores e faça parte dessa corrente do bem.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </PublicLayout>
  );
}
