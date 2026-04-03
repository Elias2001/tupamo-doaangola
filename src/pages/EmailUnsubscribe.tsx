import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Mail, MailX, CheckCircle, ArrowLeft, Loader2 } from "lucide-react";
import { Helmet } from "react-helmet-async";

export default function EmailUnsubscribe() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(true);

  const token = searchParams.get("token");
  const userEmail = searchParams.get("email");

  useEffect(() => {
    const verifyToken = async () => {
      if (userEmail) {
        setEmail(userEmail);
      }
      setVerifying(false);
    };

    verifyToken();
  }, [token, userEmail]);

  const handleUnsubscribe = async () => {
    setLoading(true);
    try {
      // Try to get user by email if provided
      if (userEmail) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("id")
          .eq("email", userEmail)
          .single();

        if (profile) {
          // Update notification preferences
          const { error } = await supabase
            .from("notification_preferences")
            .upsert({
              user_id: profile.id,
              email_enabled: false,
              updated_at: new Date().toISOString(),
            }, {
              onConflict: "user_id",
            });

          if (error) throw error;
        }
      }

      // If user is logged in, also update their preferences
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from("notification_preferences")
          .upsert({
            user_id: user.id,
            email_enabled: false,
            updated_at: new Date().toISOString(),
          }, {
            onConflict: "user_id",
          });
      }

      setSuccess(true);
      toast.success("Você foi removido da lista de emails com sucesso.");
    } catch (error: any) {
      console.error("Error unsubscribing:", error);
      toast.error("Erro ao cancelar inscrição. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeepSubscribed = () => {
    toast.info("Você continuará recebendo nossos emails.");
    navigate("/settings");
  };

  if (verifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Cancelar Inscrição | DoaAngola</title>
        <meta name="description" content="Gerencie suas preferências de email do DoaAngola" />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
        <Card className="w-full max-w-md">
          {!success ? (
            <>
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center">
                  <MailX className="h-8 w-8 text-destructive" />
                </div>
                <CardTitle className="text-2xl">Cancelar Inscrição</CardTitle>
                <CardDescription className="mt-2">
                  {email ? (
                    <>Você está prestes a cancelar o recebimento de emails para <strong>{email}</strong>.</>
                  ) : (
                    <>Você está prestes a cancelar o recebimento de emails do DoaAngola.</>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground mb-2">Ao cancelar a inscrição, você não receberá mais:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Alertas de pedidos urgentes de sangue</li>
                    <li>Notificações de campanhas de doação</li>
                    <li>Lembretes de elegibilidade para nova doação</li>
                    <li>Atualizações sobre sua conta</li>
                  </ul>
                </div>
                
                <div className="rounded-lg bg-primary/5 border border-primary/20 p-4 text-sm">
                  <p className="flex items-start gap-2">
                    <Mail className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                    <span>
                      <strong>Dica:</strong> Você pode ajustar suas preferências de notificação nas configurações para receber apenas os tipos de email que deseja.
                    </span>
                  </p>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={handleUnsubscribe}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processando...
                    </>
                  ) : (
                    <>
                      <MailX className="mr-2 h-4 w-4" />
                      Confirmar Cancelamento
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleKeepSubscribed}
                  disabled={loading}
                >
                  Manter Inscrição
                </Button>
              </CardFooter>
            </>
          ) : (
            <>
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center">
                  <CheckCircle className="h-8 w-8 text-green-500" />
                </div>
                <CardTitle className="text-2xl">Inscrição Cancelada</CardTitle>
                <CardDescription className="mt-2">
                  Você não receberá mais emails do DoaAngola.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg bg-muted p-4 text-sm text-muted-foreground text-center">
                  <p>Mudou de ideia? Você pode reativar as notificações por email a qualquer momento nas configurações da sua conta.</p>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                <Button
                  variant="default"
                  className="w-full"
                  onClick={() => navigate("/settings")}
                >
                  Ir para Configurações
                </Button>
                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() => navigate("/")}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Voltar ao Início
                </Button>
              </CardFooter>
            </>
          )}
          
          {/* LGPD Compliance Notice */}
          <div className="px-6 pb-6">
            <p className="text-xs text-center text-muted-foreground">
              Em conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018). 
              Seus dados pessoais são tratados com segurança e você tem o direito de solicitar 
              acesso, correção ou exclusão a qualquer momento.
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
