const API_BASE = import.meta.env.VITE_API_BASE || '';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeToPushNotifications(): Promise<boolean> {
  if (!('Notification' in window)) return false;

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') return false;

  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return true; // Local Notification API is still granted
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const keyRes = await fetch(`${API_BASE}/api/push/public-key`);
    if (!keyRes.ok) return false;
    const { publicKey } = await keyRes.json();
    if (!publicKey) return false;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });
    }

    await fetch(`${API_BASE}/api/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subscription.toJSON()),
    });
    return true;
  } catch {
    return false;
  }
}

export async function triggerEmergencyPush(title: string, body: string): Promise<void> {
  // 1. Fire backend Web Push to all subscribed devices
  try {
    await fetch(`${API_BASE}/api/push/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body }),
    });
  } catch {
    // Ignore if offline
  }

  // 2. Also display an immediate local notification if permission is granted
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          await reg.showNotification(title, {
            body,
            icon: '/icons/icon-192.svg',
            badge: '/icons/icon-192.svg',
            tag: 'bhumiguard-emergency',
          });
          return;
        }
      }
      new Notification(title, { body, icon: '/icons/icon-192.svg' });
    } catch {
      // Fallback safely
    }
  }
}
