/**
 * Utility to manage Web Notifications and device vibration for Staff / Waiters.
 */

export interface StaffNotificationPayload {
  title: string;
  body: string;
  tag?: string;
  icon?: string;
  badge?: string;
  url?: string;
  vibrate?: number[];
  requireInteraction?: boolean;
}

/**
 * Requests Notification permission from the browser/PWA if not already decided.
 */
export async function requestNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "default") {
    try {
      return await Notification.requestPermission();
    } catch {
      return Notification.permission;
    }
  }
  return Notification.permission;
}

/**
 * Dispatches a native device notification (even if app is minimized/tab in background).
 */
export async function sendStaffNotification(payload: StaffNotificationPayload): Promise<void> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return;
  }

  // Trigger device vibration if supported (works on Android phones)
  if (payload.vibrate && typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(payload.vibrate);
    } catch {}
  }

  if (Notification.permission !== "granted") {
    return;
  }

  const options: NotificationOptions & { vibrate?: number[] } = {
    body: payload.body,
    icon: payload.icon || "/icons/staff-192.png",
    badge: payload.badge || "/icons/staff-192.png",
    tag: payload.tag || "dineai-staff-alert",
    data: { url: payload.url || "/waiter" },
    vibrate: payload.vibrate || [300, 100, 300, 100, 500],
    requireInteraction: payload.requireInteraction ?? true,
  };

  try {
    // Prefer Service Worker notification for background/PWA reliability
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      if (registration && "showNotification" in registration) {
        await registration.showNotification(payload.title, options);
        return;
      }
    }

    // Fallback to standard Window Notification
    const notif = new Notification(payload.title, options);
    notif.onclick = () => {
      window.focus();
      if (payload.url) {
        window.location.href = payload.url;
      }
      notif.close();
    };
  } catch (err) {
    console.warn("Failed to display notification:", err);
  }
}
