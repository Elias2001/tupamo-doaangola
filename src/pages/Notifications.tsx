import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Bell, AlertTriangle, CheckCircle, Clock, CheckCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";

type FilterType = "all" | "urgent" | "success" | "info";

export default function Notifications() {
  const { profile } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");

  useEffect(() => {
    if (!profile?.id) return;
    
    fetchNotifications();

    const channel = supabase
      .channel("notifications_changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${profile.id}`,
        },
        (payload) => {
          setNotifications((prev) => [payload.new, ...prev]);
          toast.info(payload.new.title);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id]);

  const fetchNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", profile?.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", id);

      if (error) throw error;

      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
      if (unreadIds.length === 0) return;

      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true })
        .in("id", unreadIds);

      if (error) throw error;

      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success("Todas as notificações marcadas como lidas");
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  const deleteNotification = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const { error } = await supabase
        .from("notifications")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setNotifications((prev) => prev.filter((n) => n.id !== id));
      toast.success("Notificação removida");
    } catch (error) {
      console.error("Error deleting notification:", error);
      toast.error("Erro ao remover notificação");
    }
  };

  const deleteAllRead = async () => {
    try {
      const readIds = notifications.filter((n) => n.is_read).map((n) => n.id);
      if (readIds.length === 0) return;

      const { error } = await supabase
        .from("notifications")
        .delete()
        .in("id", readIds);

      if (error) throw error;

      setNotifications((prev) => prev.filter((n) => !n.is_read));
      toast.success(`${readIds.length} notificação${readIds.length > 1 ? "ões" : ""} removida${readIds.length > 1 ? "s" : ""}`);
    } catch (error) {
      console.error("Error deleting read notifications:", error);
      toast.error("Erro ao remover notificações");
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "urgent":
        return <AlertTriangle className="h-5 w-5 text-destructive" />;
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      default:
        return <Bell className="h-5 w-5 text-primary" />;
    }
  };

  const getNotificationBadge = (type: string) => {
    switch (type) {
      case "urgent":
        return <Badge variant="destructive">Urgente</Badge>;
      case "success":
        return <Badge className="bg-green-600 hover:bg-green-700">Sucesso</Badge>;
      default:
        return <Badge variant="secondary">Info</Badge>;
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (filter === "all") return true;
    if (filter === "info") return n.type !== "urgent" && n.type !== "success";
    return n.type === filter;
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Notificações</h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              {unreadCount > 0 
                ? `${unreadCount} não lida${unreadCount > 1 ? "s" : ""}` 
                : "Todas lidas"}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            {notifications.some((n) => n.is_read) && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="w-full sm:w-auto text-destructive hover:text-destructive">
                    <Trash2 className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Limpar lidas</span>
                    <span className="sm:hidden">Limpar</span>
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remover notificações lidas?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Esta ação irá remover permanentemente {notifications.filter((n) => n.is_read).length} notificação{notifications.filter((n) => n.is_read).length > 1 ? "ões" : ""} lida{notifications.filter((n) => n.is_read).length > 1 ? "s" : ""}.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={deleteAllRead} className="bg-destructive hover:bg-destructive/90">
                      Remover
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {unreadCount > 0 && (
              <Button variant="outline" onClick={markAllAsRead} className="w-full sm:w-auto">
                <CheckCheck className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Marcar todas como lidas</span>
                <span className="sm:hidden">Marcar lidas</span>
              </Button>
            )}
          </div>
        </div>

        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between space-y-3 sm:space-y-0 p-4 sm:p-6 pb-3 sm:pb-4">
            <CardTitle className="text-base sm:text-lg">Recentes</CardTitle>
            <div className="flex flex-wrap gap-1">
              <Button 
                variant={filter === "all" ? "default" : "ghost"} 
                size="sm"
                onClick={() => setFilter("all")}
                className="text-xs sm:text-sm"
              >
                Todas
              </Button>
              <Button 
                variant={filter === "urgent" ? "default" : "ghost"} 
                size="sm"
                onClick={() => setFilter("urgent")}
                className={`text-xs sm:text-sm ${filter === "urgent" ? "bg-destructive hover:bg-destructive/90" : ""}`}
              >
                <AlertTriangle className="h-3 w-3 mr-1" />
                <span className="hidden sm:inline">Urgentes</span>
                <span className="sm:hidden">Urg.</span>
              </Button>
              <Button 
                variant={filter === "success" ? "default" : "ghost"} 
                size="sm"
                onClick={() => setFilter("success")}
                className={`text-xs sm:text-sm ${filter === "success" ? "bg-green-600 hover:bg-green-700" : ""}`}
              >
                <CheckCircle className="h-3 w-3 mr-1" />
                <span className="hidden sm:inline">Sucesso</span>
                <span className="sm:hidden">OK</span>
              </Button>
              <Button 
                variant={filter === "info" ? "default" : "ghost"} 
                size="sm"
                onClick={() => setFilter("info")}
                className="text-xs sm:text-sm"
              >
                <Bell className="h-3 w-3 mr-1" />
                Info
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 sm:space-y-3 p-3 sm:p-6 pt-0 sm:pt-0">
            {filteredNotifications.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>{filter === "all" ? "Nenhuma notificação" : "Nenhuma notificação deste tipo"}</p>
              </div>
            ) : (
              filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`flex items-start gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg border cursor-pointer transition-colors ${
                    !notification.is_read 
                      ? "bg-primary/5 border-primary/20 hover:bg-primary/10" 
                      : "hover:bg-accent/50"
                  }`}
                  onClick={() => !notification.is_read && markAsRead(notification.id)}
                >
                  <div className={`p-2 rounded-lg ${!notification.is_read ? 'bg-primary/10' : 'bg-muted'}`}>
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {!notification.is_read && (
                        <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0" />
                      )}
                      <h4 className="font-semibold truncate">{notification.title}</h4>
                      {getNotificationBadge(notification.type)}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {notification.message}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
                      <Clock className="h-3 w-3" />
                      {new Date(notification.created_at).toLocaleString("pt-BR")}
                    </div>
                  </div>
                  {notification.is_read && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={(e) => deleteNotification(notification.id, e)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
