import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

// VAPID public key - this should match the one configured in secrets
const VAPID_PUBLIC_KEY = "BNbPXjJJ0NFLZfJl1xJUPGkBJqfnXFGDUNpJH8tPKCx3Hj9YT8wKXpJKjMzKpJKjMzKpJKjMzKpJKjMzKpJKjMzK";

interface PushSubscriptionState {
  isSupported: boolean;
  permission: NotificationPermission | 'unsupported';
  isSubscribed: boolean;
  isLoading: boolean;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function usePushNotifications() {
  const { user } = useAuth();
  const [state, setState] = useState<PushSubscriptionState>({
    isSupported: false,
    permission: 'unsupported',
    isSubscribed: false,
    isLoading: true,
  });
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  // Check browser support and current status
  useEffect(() => {
    const checkSupport = async () => {
      const isSupported = 'serviceWorker' in navigator && 
                          'PushManager' in window && 
                          'Notification' in window;

      if (!isSupported) {
        setState({
          isSupported: false,
          permission: 'unsupported',
          isSubscribed: false,
          isLoading: false,
        });
        return;
      }

      const permission = Notification.permission;

      try {
        // Register the push service worker
        const reg = await navigator.serviceWorker.register('/sw-push.js', {
          scope: '/'
        });
        setRegistration(reg);

        // Check if already subscribed
        const subscription = await (reg as any).pushManager.getSubscription();
        
        setState({
          isSupported: true,
          permission,
          isSubscribed: !!subscription,
          isLoading: false,
        });
      } catch (error) {
        console.error('[Push] Error during setup:', error);
        setState({
          isSupported: true,
          permission,
          isSubscribed: false,
          isLoading: false,
        });
      }
    };

    checkSupport();
  }, []);

  // Subscribe to push notifications
  const subscribe = useCallback(async (): Promise<boolean> => {
    if (!user || !registration) {
      toast.error("Você precisa estar logado para ativar notificações");
      return false;
    }

    setState(prev => ({ ...prev, isLoading: true }));

    try {
      // Request notification permission
      const permission = await Notification.requestPermission();
      
      if (permission !== 'granted') {
        toast.error("Permissão para notificações foi negada");
        setState(prev => ({ ...prev, permission, isLoading: false }));
        return false;
      }

      // Get VAPID public key from edge function
      const { data: vapidData, error: vapidError } = await supabase.functions.invoke('get-vapid-key');
      
      let vapidKey = VAPID_PUBLIC_KEY;
      if (!vapidError && vapidData?.publicKey) {
        vapidKey = vapidData.publicKey;
      }

      // Subscribe to push manager
      const applicationServerKey = urlBase64ToUint8Array(vapidKey);
      const subscription = await (registration as any).pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as BufferSource,
      });

      const subscriptionJson = subscription.toJSON();

      // Save subscription to database
      const { error: dbError } = await supabase
        .from('push_subscriptions')
        .upsert({
          user_id: user.id,
          endpoint: subscriptionJson.endpoint!,
          p256dh: subscriptionJson.keys!.p256dh,
          auth: subscriptionJson.keys!.auth,
          user_agent: navigator.userAgent,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,endpoint',
        });

      if (dbError) {
        console.error('[Push] Error saving subscription:', dbError);
        throw dbError;
      }

      setState(prev => ({ 
        ...prev, 
        permission: 'granted',
        isSubscribed: true, 
        isLoading: false 
      }));

      toast.success("Notificações push ativadas!");
      return true;

    } catch (error) {
      console.error('[Push] Subscription error:', error);
      toast.error("Erro ao ativar notificações push");
      setState(prev => ({ ...prev, isLoading: false }));
      return false;
    }
  }, [user, registration]);

  // Unsubscribe from push notifications
  const unsubscribe = useCallback(async (): Promise<boolean> => {
    if (!user || !registration) {
      return false;
    }

    setState(prev => ({ ...prev, isLoading: true }));

    try {
      const subscription = await (registration as any).pushManager.getSubscription();
      
      if (subscription) {
        await subscription.unsubscribe();

        // Remove from database
        await supabase
          .from('push_subscriptions')
          .delete()
          .eq('user_id', user.id)
          .eq('endpoint', subscription.endpoint);
      }

      setState(prev => ({ ...prev, isSubscribed: false, isLoading: false }));
      toast.success("Notificações push desativadas");
      return true;

    } catch (error) {
      console.error('[Push] Unsubscribe error:', error);
      toast.error("Erro ao desativar notificações push");
      setState(prev => ({ ...prev, isLoading: false }));
      return false;
    }
  }, [user, registration]);

  // Send a test notification
  const sendTestNotification = useCallback(async () => {
    if (!state.isSubscribed) {
      toast.error("Você precisa ativar as notificações primeiro");
      return;
    }

    try {
      const { error } = await supabase.functions.invoke('send-push-notification', {
        body: {
          test: true,
          userId: user?.id,
        },
      });

      if (error) throw error;
      toast.success("Notificação de teste enviada!");
    } catch (error) {
      console.error('[Push] Test notification error:', error);
      toast.error("Erro ao enviar notificação de teste");
    }
  }, [state.isSubscribed, user]);

  return {
    ...state,
    subscribe,
    unsubscribe,
    sendTestNotification,
  };
}
