import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RefreshCw, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const ONBOARDING_KEY = "doaangola_donor_onboarding_seen";

export function ResetOnboardingCard() {
  const { user } = useAuth();

  const handleReset = () => {
    if (!user) return;
    
    localStorage.removeItem(`${ONBOARDING_KEY}_${user.id}`);
    toast.success("Onboarding resetado! Recarregue a página para ver novamente.");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          Introdução ao DoaAngola
        </CardTitle>
        <CardDescription>
          Veja novamente a apresentação inicial sobre como usar o sistema.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={handleReset} variant="outline">
          <RefreshCw className="mr-2 h-4 w-4" />
          Ver Onboarding Novamente
        </Button>
      </CardContent>
    </Card>
  );
}
