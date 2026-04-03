import { NavLink } from "react-router-dom";
import { LayoutDashboard, Heart, Megaphone, Bell, User, FileText, CalendarClock, Droplet, HeartHandshake, Building2 } from "lucide-react";
import { useRoles } from "@/hooks/useRoles";
import { useUnreadNotifications } from "@/hooks/useUnreadNotifications";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
}

const adminNavItems: NavItem[] = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Pedidos", url: "/requests", icon: FileText },
  { title: "Doadores", url: "/donors", icon: HeartHandshake },
  { title: "Alertas", url: "/notifications", icon: Bell },
  { title: "Perfil", url: "/profile", icon: User },
];

const technicianNavItems: NavItem[] = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Agenda", url: "/scheduling", icon: CalendarClock },
  { title: "Doadores", url: "/donors", icon: HeartHandshake },
  { title: "Stock", url: "/stock", icon: Droplet },
  { title: "Perfil", url: "/profile", icon: User },
];

const donorNavItems: NavItem[] = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Pedidos", url: "/active-requests", icon: Heart },
  { title: "Campanhas", url: "/campaigns", icon: Megaphone },
  { title: "Alertas", url: "/notifications", icon: Bell },
  { title: "Perfil", url: "/profile", icon: User },
];

export function MobileBottomNav() {
  const { canManage, isTechnician, loading } = useRoles();
  const { count: unreadCount } = useUnreadNotifications();
  const { userOrganization, hasOrganization } = useUserOrganization();

  if (loading) return null;

  // Determine nav items based on role (simplified - no context switching)
  const getNavItems = () => {
    if (isTechnician) return technicianNavItems;
    if (canManage) return adminNavItems;
    return donorNavItems;
  };

  const navItems = getNavItems();
  const showManagementNav = canManage || isTechnician;

  // Show organization indicator for staff members
  const showOrgIndicator = hasOrganization && showManagementNav;

  const getRoleLabel = () => {
    if (userOrganization?.role === 'admin') return 'Admin';
    if (userOrganization?.role === 'manager') return 'Gestor';
    if (userOrganization?.role === 'technician' || userOrganization?.role === 'staff') return 'Técnico';
    return 'Staff';
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t md:hidden safe-area-bottom">
      {/* Organization indicator bar for staff */}
      {showOrgIndicator && (
        <div className="flex items-center justify-center gap-2 py-1.5 px-3 bg-primary/5 border-b border-primary/10">
          <Building2 className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-medium text-primary truncate max-w-[200px]">
            {userOrganization?.organization_name}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">
            {getRoleLabel()}
          </span>
        </div>
      )}
      
      <div className="flex items-center justify-around h-14 px-1">
        {navItems.map((item) => (
          <NavLink
            key={item.url}
            to={item.url}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center justify-center gap-1 flex-1 py-2 text-xs transition-colors relative",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )
            }
          >
            {({ isActive }) => (
              <>
                <div className="relative">
                  <item.icon className={cn("h-5 w-5", isActive && "text-primary")} />
                  {item.url === "/notifications" && unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-medium">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </div>
                <span className={cn("font-medium", isActive && "text-primary")}>
                  {item.title}
                </span>
                {isActive && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-primary rounded-full" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
