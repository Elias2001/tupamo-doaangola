import { useNavigate } from "react-router-dom";
import { UserPlus, Droplet, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function TechnicianQuickActions() {
  const navigate = useNavigate();

  const actions = [
    {
      title: "Registar Doação",
      description: "Registar uma nova doação de sangue",
      icon: UserPlus,
      onClick: () => navigate("/donors?tab=register"),
      variant: "default" as const,
    },
    {
      title: "Ver Stock",
      description: "Consultar níveis de estoque",
      icon: Droplet,
      onClick: () => navigate("/stock"),
      variant: "outline" as const,
    },
    {
      title: "Consultar Doador",
      description: "Pesquisar ficha de doador",
      icon: Users,
      onClick: () => navigate("/donors"),
      variant: "outline" as const,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Ações Rápidas</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-3">
          {actions.map((action) => (
            <Button
              key={action.title}
              variant={action.variant}
              className="h-auto flex-col items-start gap-2 p-4 text-left"
              onClick={action.onClick}
            >
              <action.icon className="h-5 w-5" />
              <div>
                <p className="font-medium">{action.title}</p>
                <p className="text-xs text-muted-foreground font-normal">
                  {action.description}
                </p>
              </div>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
