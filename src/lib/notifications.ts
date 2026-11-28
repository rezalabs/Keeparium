// Best-effort Web Notifications. There is no backend, so a digest of urgent
// entries is raised when the app opens; nothing is sent while it is closed.
// Everything degrades silently when unsupported or denied.
//
// Copy is supplied by the caller as a translator, keeping this module free of
// locale state.

import { APP_BASE } from "./constants";
import type { Translate } from "./i18n";
import type { Item } from "./types";

const DIGEST_TAG = "keeparium-digest";

export function notificationsSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator
  );
}

export function permissionState(): NotificationPermission {
  if (typeof Notification === "undefined") return "denied";
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (typeof Notification === "undefined") return "denied";
  if (Notification.permission === "default") {
    try {
      return await Notification.requestPermission();
    } catch {
      return Notification.permission;
    }
  }
  return Notification.permission;
}

function iconUrl(): string {
  return `${APP_BASE}icon-192.png`;
}

/** Show a single digest notification summarizing urgent entries. */
export async function notifyUrgentDigest(urgent: Item[], tr: Translate): Promise<void> {
  if (urgent.length === 0) return;
  if (permissionState() !== "granted") return;

  const title =
    urgent.length === 1
      ? tr("notify.titleOne")
      : tr("notify.titleMany", { n: urgent.length });
  const names = urgent.slice(0, 3).map((item) => item.name).join(", ");
  const more = urgent.length > 3 ? tr("notify.more", { n: urgent.length - 3 }) : "";

  const options: NotificationOptions = {
    body: `${names}${more}`,
    tag: DIGEST_TAG,
    icon: iconUrl(),
    badge: iconUrl(),
  };

  try {
    const registration = await navigator.serviceWorker?.getRegistration?.();
    if (registration && typeof registration.showNotification === "function") {
      await registration.showNotification(title, options);
    } else {
      new Notification(title, options);
    }
  } catch {
    // Notifications are best-effort; never crash the app over them.
  }
}
