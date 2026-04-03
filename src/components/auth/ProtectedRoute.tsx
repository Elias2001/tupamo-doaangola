import { useMemo } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useRoles } from "@/hooks/useRoles";
import { PageLoadingSpinner } from "@/components/ui/page-loading-spinner";

export type PermissionType = "authenticated" | "donor" | "operate" | "manage" | "admin";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission: PermissionType;
  redirectTo?: string;
}

export function ProtectedRoute({ 
  children, 
  requiredPermission, 
  redirectTo = "/dashboard" 
}: ProtectedRouteProps) {
  const { user, loading: authLoading } = useAuth();
  const { 
    isDonor, 
    isAdmin, 
    canOperate, 
    canManage, 
    loading: rolesLoading 
  } = useRoles();

  const hasPermission = useMemo(() => {
    // If not authenticated, no permission
    if (!user) return false;

    switch (requiredPermission) {
      case "authenticated":
        return true;
      case "donor":
        return isDonor;
      case "operate":
        return canOperate;
      case "manage":
        return canManage;
      case "admin":
        return isAdmin;
      default:
        return false;
    }
  }, [requiredPermission, user, isDonor, canOperate, canManage, isAdmin]);

  // Show loading while checking auth/roles
  if (authLoading || rolesLoading) {
    return <PageLoadingSpinner />;
  }

  // If not authenticated at all, redirect to auth
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // If authenticated but lacks permission, silently redirect to dashboard
  if (!hasPermission) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
