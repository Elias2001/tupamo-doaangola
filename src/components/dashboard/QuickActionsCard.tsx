import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Plus, 
  Megaphone, 
  Users,
  ArrowRight
} from "lucide-react";
import { useNavigate } from "react-router-dom";

interface QuickAction {
  label: string;
  description: string;
  icon: React.ReactNode;
  href: string;
  variant?: "default" | "outline";
}

export function QuickActionsCard() {
  const navigate = useNavigate();

  const actions: QuickAction[] = [
    {
      label: "Novo Pedido",
      description: "Criar pedido de sangue",
      icon: <Plus className="h-4 w-4" />,
      href: "/requests",
      variant: "default"
    },
    {
      label: "Nova Campanha",
      description: "Iniciar campanha de doação",
      icon: <Megaphone className="h-4 w-4" />,
      href: "/campaigns",
      variant: "outline"
    },
    {
      label: "Ver Doadores",
      description: "Lista de doadores cadastrados",
      icon: <Users className="h-4 w-4" />,
      href: "/donors",
      variant: "outline"
    }
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Ações Rápidas</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {actions.map((action) => (
            <Button
              key={action.label}
              variant={action.variant}
              className="h-auto flex-col items-start gap-2 p-4 justify-start"
              onClick={() => navigate(action.href)}
            >
              <div className="flex items-center gap-2 w-full">
                {action.icon}
                <span className="font-medium">{action.label}</span>
                <ArrowRight className="h-3 w-3 ml-auto opacity-50" />
              </div>
              <span className="text-xs text-muted-foreground font-normal text-left">
                {action.description}
              </span>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
