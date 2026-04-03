import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Bell, Heart, Megaphone, CheckCircle2, ArrowRight, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const ONBOARDING_KEY = "doaangola_donor_onboarding_seen";

interface OnboardingStep {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const steps: OnboardingStep[] = [
  {
    icon: <Bell className="h-8 w-8 text-primary" />,
    title: "Receba notificações importantes",
    description: "Quando houver necessidade urgente do seu tipo sanguíneo, você será notificado automaticamente. Mantenha as notificações ativadas para ajudar quem precisa!",
  },
  {
    icon: <Megaphone className="h-8 w-8 text-primary" />,
    title: "Acompanhe campanhas",
    description: "Fique por dentro de campanhas de doação na sua região. Você receberá convites personalizados baseados no seu tipo sanguíneo e localização.",
  },
  {
    icon: <Heart className="h-8 w-8 text-primary" />,
    title: "Faça a diferença",
    description: "Cada doação pode salvar até 3 vidas. Acompanhe seu impacto e conquiste badges especiais conforme você ajuda nossa comunidade.",
  },
];

export function DonorOnboardingModal() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (!user) return;

    // Check if user has seen onboarding
    const seen = localStorage.getItem(`${ONBOARDING_KEY}_${user.id}`);
    if (!seen) {
      // Small delay to let the dashboard load first
      const timer = setTimeout(() => setOpen(true), 1000);
      return () => clearTimeout(timer);
    }
  }, [user]);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleComplete = () => {
    if (user) {
      localStorage.setItem(`${ONBOARDING_KEY}_${user.id}`, "true");
    }
    setOpen(false);
  };

  const handleSkip = () => {
    handleComplete();
  };

  const isLastStep = currentStep === steps.length - 1;
  const step = steps[currentStep];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            {step.icon}
          </div>
          <DialogTitle className="text-xl">{step.title}</DialogTitle>
          <DialogDescription className="text-base pt-2">
            {step.description}
          </DialogDescription>
        </DialogHeader>

        {/* Progress Indicator */}
        <div className="flex justify-center gap-2 py-4">
          {steps.map((_, index) => (
            <div
              key={index}
              className={`h-2 w-2 rounded-full transition-colors ${
                index === currentStep
                  ? "bg-primary"
                  : index < currentStep
                  ? "bg-primary/50"
                  : "bg-muted"
              }`}
            />
          ))}
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button onClick={handleNext} className="w-full">
            {isLastStep ? (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Começar a doar
              </>
            ) : (
              <>
                Próximo
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
          {!isLastStep && (
            <Button variant="ghost" onClick={handleSkip} className="w-full">
              Pular introdução
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
