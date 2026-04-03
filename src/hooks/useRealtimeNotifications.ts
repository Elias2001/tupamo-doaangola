import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  user_id: string;
}

export function useRealtimeNotifications() {
  const { user } = useAuth();
  const notifiedIds = useRef<Set<string>>(new Set());
  const permissionRequested = useRef(false);

  // Request browser notification permission on mount
  useEffect(() => {
    if (user && !permissionRequested.current && "Notification" in window) {
      permissionRequested.current = true;
      if (Notification.permission === "default") {
        Notification.requestPermission();
      }
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;

    // Listen for new notifications for this user
    const channel = supabase
      .channel("user-notifications-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const notification = payload.new as Notification;
          
          // Avoid duplicate notifications
          if (notifiedIds.current.has(notification.id)) return;
          notifiedIds.current.add(notification.id);

          // Show browser notification if permitted
          if ("Notification" in window && Notification.permission === "granted") {
            new window.Notification(notification.title, {
              body: notification.message,
              icon: "/pwa-192x192.png",
              tag: notification.id,
            });
          }

          // Play sound for urgent notifications
          if (notification.type === "urgent") {
            playNotificationSound();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);
}

function playNotificationSound() {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = "sine";
    gainNode.gain.value = 0.3;

    oscillator.start();
    
    // Two beeps
    setTimeout(() => {
      oscillator.frequency.value = 600;
    }, 150);
    
    setTimeout(() => {
      oscillator.stop();
      audioContext.close();
    }, 300);
  } catch (e) {
    // Audio not supported or blocked
    console.log("Could not play notification sound");
  }
}
