import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Heart, AlertTriangle, Mail, ArrowLeft, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useRateLimiter } from "@/hooks/useSecureForm";
import { strongPasswordSchema } from "@/lib/validations";

const signupSchema = z.object({
  email: z.string().email("Email inválido"),
  password: strongPasswordSchema,
  fullName: z.string().min(3, "Nome completo é obrigatório"),
});

type AuthMode = "login" | "signup" | "forgot-password";

export default function Auth() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [loading, setLoading] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [formData, setFormData] = useState({
    credential: "",
    password: "",
    fullName: "",
    resetEmail: "",
  });
  const [rateLimitInfo, setRateLimitInfo] = useState({ blocked: false, waitTime: 0 });
  const navigate = useNavigate();

  const { checkRateLimit: checkLoginLimit } = useRateLimiter(5, 5 * 60 * 1000);
  const { checkRateLimit: checkSignupLimit } = useRateLimiter(3, 10 * 60 * 1000);

  const isEmail = (value: string) => value.includes("@");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rateLimitResult = mode === "login"
      ? checkLoginLimit(`login-${formData.credential}`)
      : checkSignupLimit(`signup-${formData.credential}`);

    if (!rateLimitResult.allowed) {
      setRateLimitInfo({ blocked: true, waitTime: rateLimitResult.waitTime });
      toast.error(`Muitas tentativas. Aguarde ${rateLimitResult.waitTime} segundos.`);
      return;
    }

    setRateLimitInfo({ blocked: false, waitTime: 0 });
    setLoading(true);

    try {
      if (mode === "login") {
        if (isEmail(formData.credential)) {
          // Donor login via email
          const { data, error } = await supabase.auth.signInWithPassword({
            email: formData.credential,
            password: formData.password,
          });
          if (error) throw error;
          if (data.user) {
            toast.success("Login realizado com sucesso!");
            navigate("/dashboard");
          }
        } else {
          // Staff login via username
          const { data, error } = await supabase.functions.invoke("staff-login", {
            body: {
              username: formData.credential.toLowerCase(),
              password: formData.password,
            },
          });
          if (error) throw new Error(error.message || "Erro ao fazer login");
          if (data?.error) throw new Error(data.error);
          if (data?.session) {
            await supabase.auth.setSession({
              access_token: data.session.access_token,
              refresh_token: data.session.refresh_token,
            });
            toast.success("Login realizado com sucesso!");
            navigate("/dashboard");
          }
        }
      } else if (mode === "signup") {
        signupSchema.parse({
          email: formData.credential,
          password: formData.password,
          fullName: formData.fullName,
        });

        const { error } = await supabase.auth.signUp({
          email: formData.credential,
          password: formData.password,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
            data: { full_name: formData.fullName, role: "donor" },
          },
        });
        if (error) throw error;
        toast.success("Cadastro realizado com sucesso! Você já pode fazer login.");
        setMode("login");
      }
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        console.error("Auth error:", error);
        toast.error(error.message || "Erro ao processar solicitação");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (!formData.resetEmail) {
        toast.error("Por favor, insira seu email");
        return;
      }
      if (!isEmail(formData.resetEmail)) {
        toast.error("A recuperação de senha é apenas para contas com email. Funcionários devem contactar o administrador.");
        return;
      }
      const { error } = await supabase.auth.resetPasswordForEmail(formData.resetEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setResetEmailSent(true);
      toast.success("Email de recuperação enviado!");
    } catch (error: any) {
      console.error("Password reset error:", error);
      toast.error(error.message || "Erro ao enviar email de recuperação");
    } finally {
      setLoading(false);
    }
  };

  // Forgot password success
  if (mode === "forgot-password" && resetEmailSent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-primary/10 p-4">
        <Card className="w-full max-w-md shadow-xl">
          <CardContent className="pt-6 text-center space-y-4">
            <div className="flex justify-center">
              <div className="p-4 rounded-full bg-success/10">
                <CheckCircle className="h-12 w-12 text-success" />
              </div>
            </div>
            <h2 className="text-2xl font-bold">Email Enviado!</h2>
            <p className="text-muted-foreground">
              Enviamos um link de recuperação para <strong>{formData.resetEmail}</strong>.
              Verifique sua caixa de entrada e spam.
            </p>
            <Button onClick={() => { setMode("login"); setResetEmailSent(false); }} className="w-full">
              Voltar para Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Forgot password form
  if (mode === "forgot-password") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-primary/10 p-4">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="text-center space-y-4">
            <div className="flex items-center justify-center gap-2">
              <Heart className="h-10 w-10 text-primary" />
              <h1 className="text-2xl font-bold text-primary">DoaAngola</h1>
            </div>
            <div>
              <CardTitle className="text-2xl">Recuperar Senha</CardTitle>
              <CardDescription className="mt-2">
                Digite seu email para receber um link de recuperação
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="resetEmail">
                  <Mail className="h-4 w-4 inline mr-2" />
                  Email
                </Label>
                <Input
                  id="resetEmail"
                  type="email"
                  placeholder="seu@email.com"
                  value={formData.resetEmail}
                  onChange={(e) => setFormData({ ...formData, resetEmail: e.target.value })}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Enviando..." : "Enviar Link de Recuperação"}
              </Button>
            </form>
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setMode("login")}
                className="text-sm text-primary hover:underline inline-flex items-center gap-1"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar para Login
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Login / Signup
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-primary/10 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center space-y-4">
          <div className="flex items-center justify-center gap-2">
            <Heart className="h-10 w-10 text-primary" />
            <h1 className="text-2xl font-bold text-primary">DoaAngola</h1>
          </div>
          <div>
            <CardTitle className="text-2xl">
              {mode === "login" ? "Bem-vindo de volta" : "Criar conta de Doador"}
            </CardTitle>
            {mode === "signup" && (
              <CardDescription className="mt-1">
                Cadastre-se para doar sangue e salvar vidas
              </CardDescription>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Nome Completo</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Digite seu nome completo"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  required
                />
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="credential">
                {mode === "signup" ? "Email" : "Email ou Nome de Utilizador"}
              </Label>
              <Input
                id="credential"
                type={mode === "signup" ? "email" : "text"}
                placeholder={mode === "signup" ? "seu@email.com" : "Email ou nome de utilizador"}
                value={formData.credential}
                onChange={(e) => setFormData({ ...formData, credential: e.target.value })}
                required
                autoComplete={mode === "signup" ? "email" : "username"}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />
            </div>

            {rateLimitInfo.blocked && (
              <Alert variant="destructive" className="border-destructive/50 bg-destructive/10">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Demasiadas tentativas. Aguarde {rateLimitInfo.waitTime} segundos antes de tentar novamente.
                </AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={loading || rateLimitInfo.blocked}>
              {loading ? "Processando..." : mode === "login" ? "Entrar" : "Criar Conta"}
            </Button>
          </form>

          <div className="mt-4 space-y-3 text-center text-sm">
            {mode === "login" && (
              <button
                type="button"
                onClick={() => setMode("forgot-password")}
                className="text-muted-foreground hover:text-primary hover:underline text-xs"
              >
                Esqueci minha senha
              </button>
            )}

            <div>
              <button
                type="button"
                onClick={() => setMode(mode === "login" ? "signup" : "login")}
                className="text-primary hover:underline"
              >
                {mode === "login" ? "Não tem uma conta? Cadastre-se" : "Já tem uma conta? Faça login"}
              </button>
            </div>

            {mode === "login" && (
              <div className="pt-2 border-t border-border">
                <a
                  href="/request-donation"
                  className="text-muted-foreground hover:text-primary hover:underline text-sm"
                >
                  Precisa de doação de sangue para um familiar? Indique aqui
                </a>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
