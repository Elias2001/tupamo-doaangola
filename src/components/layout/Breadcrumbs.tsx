import React from "react";
import { useLocation, Link } from "react-router-dom";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Home } from "lucide-react";

const routeNames: Record<string, string> = {
  dashboard: "Dashboard",
  stock: "Estoque de Sangue",
  requests: "Pedidos Hospitalares",
  "family-requests": "Solicitações de Familiares",
  campaigns: "Campanhas",
  notifications: "Notificações",
  donors: "Doadores",
  analytics: "Analytics",
  reports: "Relatórios",
  settings: "Configurações",
  profile: "Perfil",
  "active-requests": "Pedidos Ativos",
  "my-donations": "Minhas Doações",
  "request-donation": "Indicar Necessidade",
  "request-volunteers": "Voluntários",
  approvals: "Aprovações",
  "track-request": "Rastrear Pedido",
  participants: "Participantes",
  // New routes
  "organization-members": "Membros da Organização",
  organizations: "Organizações",
  scheduling: "Agendamento",
  rewards: "Recompensas",
  "rewards-management": "Gestão de Recompensas",
  "my-volunteers": "Meus Voluntariados",
  "verify-certificate": "Verificar Certificado",
};

export function Breadcrumbs() {
  const location = useLocation();
  const pathnames = location.pathname.split("/").filter((x) => x);

  // Don't show breadcrumbs on dashboard (home)
  if (pathnames.length === 0 || (pathnames.length === 1 && pathnames[0] === "dashboard")) {
    return null;
  }

  return (
    <Breadcrumb className="mb-4">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link to="/dashboard" className="flex items-center gap-1">
              <Home className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only">Início</span>
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>

        {pathnames.map((name, index) => {
          const routeTo = `/${pathnames.slice(0, index + 1).join("/")}`;
          const isLast = index === pathnames.length - 1;
          const displayName = routeNames[name] || name.charAt(0).toUpperCase() + name.slice(1);

          return (
            <React.Fragment key={name}>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>{displayName}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link to={routeTo}>{displayName}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
