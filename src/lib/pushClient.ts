/** Browser side of pop-up notifications. */

export type PushSupport = "ok" | "needs-install" | "unsupported" | "blocked";

export function pushSupport(): PushSupport {
  const ready = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (!ready) {
    // iPhones only allow pop-ups for sites added to the Home Screen.
    const apple = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    return apple ? "needs-install" : "unsupported";
  }
  return Notification.permission === "denied" ? "blocked" : "ok";
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!("serviceWorker" in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager?.getSubscription()) ?? null;
}

export async function callNotifications(method: "PATCH" | "POST" | "DELETE", data: unknown): Promise<void> {
  const res = await fetch("/api/notifications", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (res.ok && !res.redirected) return;
  const reply = (await res.json().catch(() => null)) as { error?: string } | null;
  throw new Error(reply?.error ?? "Please sign in again.");
}

/** Must run from a tap. Returns the device's address, or null if refused. */
export async function turnOnPush(publicKey: string): Promise<string | null> {
  if ((await Notification.requestPermission()) !== "granted") return null;
  await navigator.serviceWorker.register("/sw.js");
  const registration = await navigator.serviceWorker.ready;
  // Start clean: an old subscription may use a different server key.
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  await callNotifications("POST", subscription.toJSON());
  return subscription.endpoint;
}

export async function turnOffPush(): Promise<void> {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await callNotifications("DELETE", { endpoint: subscription.endpoint });
  await subscription.unsubscribe();
}
