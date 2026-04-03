// Service Worker para Push Notifications - BloodLink Angola
// Este service worker lida com notificações push em segundo plano

self.addEventListener('push', function(event) {
  console.log('[SW Push] Push notification received');
  
  let data = {
    title: 'BloodLink Angola',
    body: 'Novo pedido de doação de sangue',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: 'blood-request',
    url: '/active-requests'
  };

  try {
    if (event.data) {
      const payload = event.data.json();
      data = { ...data, ...payload };
    }
  } catch (e) {
    console.error('[SW Push] Error parsing push data:', e);
  }

  const options = {
    body: data.body,
    icon: data.icon || '/pwa-192x192.png',
    badge: data.badge || '/pwa-192x192.png',
    vibrate: [200, 100, 200, 100, 200],
    tag: data.tag || 'blood-request',
    renotify: true,
    requireInteraction: data.urgency === 'critical',
    actions: [
      { action: 'view', title: '👁️ Ver Pedido' },
      { action: 'dismiss', title: '✕ Dispensar' }
    ],
    data: {
      url: data.url || '/active-requests',
      requestId: data.requestId,
      urgency: data.urgency
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', function(event) {
  console.log('[SW Push] Notification clicked:', event.action);
  
  event.notification.close();

  if (event.action === 'dismiss') {
    return;
  }

  // Default action or 'view' action - open the URL
  const urlToOpen = event.notification.data?.url || '/active-requests';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(function(clientList) {
        // Check if there's already a window open
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.focus();
            client.navigate(urlToOpen);
            return;
          }
        }
        // No window open, open a new one
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

self.addEventListener('notificationclose', function(event) {
  console.log('[SW Push] Notification closed');
});

// Handle push subscription change (e.g., when browser renews subscription)
self.addEventListener('pushsubscriptionchange', function(event) {
  console.log('[SW Push] Push subscription changed');
  
  event.waitUntil(
    self.registration.pushManager.subscribe(event.oldSubscription.options)
      .then(function(subscription) {
        console.log('[SW Push] Re-subscribed successfully');
        // Note: In a real app, you would send this to your server
        // This requires additional implementation
      })
      .catch(function(error) {
        console.error('[SW Push] Failed to re-subscribe:', error);
      })
  );
});
