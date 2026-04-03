import { LayoutDashboard, Users, FileText, Settings, Heart, BarChart3, Megaphone, HeartHandshake, HandHeart, Gift, Building2, UsersRound, CalendarClock, Droplet, ClipboardList } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { useRoles } from "@/hooks/useRoles";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  const { canManage, isDonor, isAdmin, isTechnician, loading } = useRoles();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  // Menu base para Gestores (sem criar organizações, sem configurações)
  const managerItems = [{
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard
  }, {
    title: "Pedidos de Sangue",
    url: "/requests",
    icon: FileText
  }, {
    title: "Stock de Sangue",
    url: "/stock",
    icon: Droplet
  }, {
    title: "Agendamentos",
    url: "/scheduling",
    icon: CalendarClock
  }, {
    title: "Campanhas",
    url: "/campaigns",
    icon: Megaphone
  }, {
    title: "Doadores",
    url: "/donors",
    icon: Users
  }, {
    title: "Programa de Recompensas",
    url: "/rewards-management",
    icon: Gift
  }, {
    title: "Membros da Org",
    url: "/organization-members",
    icon: UsersRound
  }, {
    title: "Analytics",
    url: "/analytics",
    icon: BarChart3
  }, {
    title: "Relatórios",
    url: "/reports",
    icon: ClipboardList
  }];

  // Menu completo para Admins (inclui organizações e configurações)
  const adminItems = [
    ...managerItems,
    {
      title: "Organizações",
      url: "/organizations",
      icon: Building2
    },
    {
      title: "Configurações",
      url: "/settings",
      icon: Settings
    }
  ];

  // Menu para Técnico do Banco de Sangue (operacional) - Sem configurações
  const technicianItems = [{
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard
  }, {
    title: "Agendamentos do Dia",
    url: "/scheduling",
    icon: CalendarClock
  }, {
    title: "Gestão de Doadores",
    url: "/donors",
    icon: HeartHandshake
  }, {
    title: "Stock de Sangue",
    url: "/stock",
    icon: Droplet
  }];

  // Menu para Doador/Familiar
  const donorItems = [{
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard
  }, {
    title: "Pedidos Ativos",
    url: "/active-requests",
    icon: Heart
  }, {
    title: "Agendar Doação",
    url: "/scheduling",
    icon: CalendarClock
  }, {
    title: "Meus Voluntariados",
    url: "/my-volunteers",
    icon: HandHeart
  }, {
    title: "Recompensas",
    url: "/rewards",
    icon: Gift
  }, {
    title: "Campanhas",
    url: "/campaigns",
    icon: Megaphone
  }];

  // Determine which menu to show based on role (simplified - no context switching)
  const getMenuItems = () => {
    if (isTechnician) return technicianItems;
    if (isAdmin) return adminItems;
    if (canManage) return managerItems;
    return donorItems;
  };

  const menuItems = getMenuItems();
  const showManagementMenu = canManage || isTechnician;
  
  return (
    <Sidebar className="border-r border-sidebar-border" collapsible="icon">
      <SidebarContent className="bg-sidebar">
        <div className={cn("py-6 border-b border-sidebar-border", isCollapsed ? "px-3" : "px-6")}>
          <div className="flex items-center gap-2 overflow-hidden">
            <Heart className="h-6 w-6 text-primary fill-primary shrink-0" />
            <h2 className={cn("text-lg font-bold text-sidebar-foreground whitespace-nowrap", isCollapsed && "opacity-0 w-0")}>DoaAngola</h2>
          </div>
        </div>


        <div className="py-4">
          <SidebarGroup>
            <SidebarGroupLabel className={cn("text-xs font-semibold text-muted-foreground mb-2 overflow-hidden", isCollapsed ? "opacity-0 h-0 px-0" : "h-auto px-6")}>
              {showManagementMenu ? (isTechnician ? "Operações" : "Sistema") : "Menu"}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {!loading && menuItems.map(item => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild tooltip={isCollapsed ? item.title : undefined}>
                      <NavLink 
                        to={item.url} 
                        end={item.url === "/dashboard"} 
                        className={({ isActive }) => cn(
                          "flex items-center gap-3 py-2.5 text-sm rounded-md mx-2",
                          isCollapsed ? "px-2 justify-center" : "px-4",
                          isActive 
                            ? "bg-primary text-primary-foreground font-medium" 
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        )}
                      >
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span className={cn("whitespace-nowrap", isCollapsed && "opacity-0 w-0")}>
                          {item.title}
                        </span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {!loading && !showManagementMenu && (
            <>
              <Separator className="my-4 bg-sidebar-border" />
              <SidebarGroup>
                <SidebarGroupLabel className={cn("text-xs font-semibold text-muted-foreground mb-2 overflow-hidden", isCollapsed ? "opacity-0 h-0 px-0" : "h-auto px-6")}>
                  Ações
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <SidebarMenuButton asChild tooltip={isCollapsed ? "Indicar Necessidade" : undefined}>
                        <NavLink 
                          to="/request-donation" 
                          className={({ isActive }) => cn(
                            "flex items-center gap-3 py-2.5 text-sm rounded-md mx-2",
                            isCollapsed ? "px-2 justify-center" : "px-4",
                            isActive 
                              ? "bg-primary text-primary-foreground font-medium" 
                              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                          )}
                        >
                          <HeartHandshake className="h-4 w-4 shrink-0" />
                          <span className={cn("whitespace-nowrap", isCollapsed && "opacity-0 w-0")}>
                            Indicar Necessidade
                          </span>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </>
          )}
        </div>
      </SidebarContent>
    </Sidebar>
  );
}
