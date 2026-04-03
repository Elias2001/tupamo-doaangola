import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useUnreadNotifications() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);
  const [hasNewNotification, setHasNewNotification] = useState(false);
  const previousCount = useRef(0);

  useEffect(() => {
    if (!user) {
      setCount(0);
      return;
    }

    const fetchCount = async () => {
      const { count: unreadCount, error } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_read", false);

      if (!error && unreadCount !== null) {
        // Check if count increased (new notification)
        if (unreadCount > previousCount.current) {
          setHasNewNotification(true);
          // Remove pulse after 3 seconds
          setTimeout(() => setHasNewNotification(false), 3000);
        }
        previousCount.current = unreadCount;
        setCount(unreadCount);
      }
    };

    fetchCount();

    // Subscribe to realtime changes
    const channel = supabase
      .channel("unread-notifications-count")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        () => fetchCount()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return { count, hasNewNotification };
}
