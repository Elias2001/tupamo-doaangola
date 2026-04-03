import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { PageTransition } from "./PageTransition";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate, useNavigate } from "react-router-dom";
import { Bell, User, Settings, LogOut, PanelLeft, AlertTriangle, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";
import { useUnreadNotifications } from "@/hooks/useUnreadNotifications";
import { useUrgentRequestAlerts } from "@/hooks/useUrgentRequestAlerts";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { Breadcrumbs } from "./Breadcrumbs";
import { MobileBottomNav } from "./MobileBottomNav";
import { useIsMobile } from "@/hooks/use-mobile";
import { useUrgentRequestsCount } from "@/hooks/useUrgentRequestsCount";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, profile, loading: authLoading } = useAuth();
  const { isAdmin, isDonor, canManage, loading: rolesLoading, isOrgAdmin, isOrgManager, isOrgTechnician } = useRoles();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  // Get user organization info
  const { userOrganization, hasOrganization } = useUserOrganization();

  // Enable realtime notifications for managers
  useRealtimeNotifications();
  
  // Enable urgent request alerts for managers
  useUrgentRequestAlerts();
  
  // Get unread notifications count
  const { count: unreadCount, hasNewNotification } = useUnreadNotifications();
  
  // Get urgent requests count for managers
  const { data: urgentCount = 0 } = useUrgentRequestsCount();

  // Wait for BOTH auth and roles to finish loading
  if (authLoading || rolesLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(n => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getRoleLabel = () => {
    if (isAdmin) return "Administrador do Sistema";
    if (isOrgAdmin) return "Admin da Organização";
    if (isOrgManager) return "Gestor";
    if (isOrgTechnician) return "Técnico";
    if (isDonor) return "Doador";
    return "Usuário";
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-muted/30">
        {/* Hide sidebar on mobile */}
        {!isMobile && <AppSidebar />}
        <main className="flex-1 flex flex-col pb-20 md:pb-0">
          <header className="h-14 md:h-16 bg-card border-b flex items-center justify-between px-3 md:px-6 shadow-sm">
            <div className="flex items-center gap-3">
              {!isMobile && (
                <SidebarTrigger className="h-9 w-9 text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
                  <PanelLeft className="h-5 w-5" />
                </SidebarTrigger>
              )}
              
              {/* Organization indicator for staff members */}
              {hasOrganization && !isDonor && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-lg">
                      <Building2 className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium text-primary max-w-[200px] truncate">
                        {userOrganization?.organization_name}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {userOrganization?.role === 'admin' ? 'Admin' : 
                         userOrganization?.role === 'manager' ? 'Gestor' : 'Staff'}
                      </Badge>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Você está a gerir dados de {userOrganization?.organization_name}</p>
                  </TooltipContent>
                </Tooltip>
              )}
              
              {/* Admin indicator when viewing all data */}
              {isAdmin && !hasOrganization && (
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                  <Building2 className="h-4 w-4 text-amber-600" />
                  <span className="text-sm font-medium text-amber-600">
                    Modo Administrador
                  </span>
                </div>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <ThemeToggle />
              {/* Urgent requests badge - only for managers */}
              {canManage && urgentCount > 0 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="relative" 
                      onClick={() => navigate("/requests")}
                    >
                      <AlertTriangle className="h-5 w-5 text-destructive" />
                      <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center font-medium animate-pulse ring-2 ring-destructive ring-offset-2 ring-offset-background">
                        {urgentCount > 99 ? "99+" : urgentCount}
                      </span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{urgentCount} pedido{urgentCount > 1 ? "s" : ""} urgente{urgentCount > 1 ? "s" : ""} pendente{urgentCount > 1 ? "s" : ""}</p>
                  </TooltipContent>
                </Tooltip>
              )}
              {!isMobile && (
                <Button variant="ghost" size="icon" className="relative" onClick={() => navigate("/notifications")}>
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span 
                      className={`absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center font-medium ${hasNewNotification ? "animate-pulse ring-2 ring-destructive ring-offset-2 ring-offset-background" : ""}`}
                    >
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Avatar className="h-8 w-8 cursor-pointer">
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                      {profile?.full_name ? getInitials(profile.full_name) : "U"}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[280px]" align="end">
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{getRoleLabel()}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {profile?.email || user?.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/profile")}>
                    <User className="mr-2 h-4 w-4" />
                    <span>Perfil</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/settings")}>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Configurações</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sair</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <div className="flex-1 p-3 md:p-6 overflow-auto">
            <Breadcrumbs />
            <PageTransition>
              {children}
            </PageTransition>
          </div>
        </main>
        {/* Mobile bottom navigation */}
        <MobileBottomNav />
      </div>
    </SidebarProvider>
  );
}
