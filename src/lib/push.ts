import { sendNotification, WebPushError } from "web-push";
import { prisma } from "@/lib/prisma";

export type PushMessage = { title: string; body: string; url: string; tag: string };

/** Null until the keys are set (`npm run push-keys`), which hides the feature. */
export const pushPublicKey = () =>
  (process.env.VAPID_PRIVATE_KEY && process.env.VAPID_PUBLIC_KEY) || null;

const PUSH_HOSTS = [
  "fcm.googleapis.com", // Chrome, Edge on Android, Samsung Internet
  "push.apple.com",
  "push.services.mozilla.com",
  "notify.windows.com",
];

/**
 * The server sends requests to this address, and it comes from the visitor's
 * browser. Accept only real push services so it can't be aimed at anything else.
 */
export function isPushEndpoint(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.port === "" &&
      PUSH_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))
    );
  } catch {
    return false;
  }
}

/** Sends a pop-up to every device these users turned on. Never throws. */
export async function pushToUsers(userIds: string[], message: PushMessage): Promise<void> {
  const publicKey = pushPublicKey();
  if (!publicKey || userIds.length === 0) return;

  const devices = await prisma.pushSubscription.findMany({ where: { userId: { in: userIds } } });
  const siteUrl = process.env.AUTH_URL ?? "";
  await Promise.all(
    devices.map(async (d) => {
      try {
        await sendNotification(
          { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
          JSON.stringify(message),
          {
            TTL: 24 * 60 * 60, // phones that are off get it within a day
            timeout: 10_000,
            vapidDetails: {
              // Push services want a contact; Apple refuses localhost.
              subject: siteUrl.startsWith("https://") ? siteUrl : "mailto:admin@example.com",
              publicKey,
              privateKey: process.env.VAPID_PRIVATE_KEY!,
            },
          },
        );
      } catch (err) {
        const status = err instanceof WebPushError ? err.statusCode : 0;
        if (status === 404 || status === 410) {
          // The browser dropped this subscription.
          await prisma.pushSubscription.deleteMany({ where: { id: d.id } });
        } else {
          console.error("[Push] failed:", status || err);
        }
      }
    }),
  );
}
