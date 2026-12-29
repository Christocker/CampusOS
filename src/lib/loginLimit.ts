/**
 * Limits failed sign-ins. Kept in memory because CampusOS runs as a single
 * process on one machine; counts reset when the app restarts.
 */
const MAX_FAILURES = 20;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_KEYS = 10_000;

type Entry = { count: number; resetAt: number };

// Next.js can load this module more than once (pages and API routes), so the
// counts live on globalThis to be shared.
const store = globalThis as unknown as { loginAttempts?: Map<string, Entry> };
const attempts = (store.loginAttempts ??= new Map<string, Entry>());

/** The address to count against. Cloudflare sets its header on tunnel traffic. */
export function clientIp(headers: Headers): string {
  return (
    headers.get("cf-connecting-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
    "unknown"
  );
}

/**
 * Counts an attempt before credentials are checked, so parallel guesses can't
 * slip past. Returns false when any key is already at the limit.
 */
export function reserveAttempt(keys: string[]): boolean {
  const now = Date.now();
  if (attempts.size > MAX_KEYS) {
    for (const [key, entry] of attempts) {
      if (entry.resetAt <= now) attempts.delete(key);
    }
  }

  const live = (key: string) => {
    const entry = attempts.get(key);
    return entry && entry.resetAt > now ? entry : undefined;
  };
  if (keys.some((key) => (live(key)?.count ?? 0) >= MAX_FAILURES)) return false;

  for (const key of keys) {
    const entry = live(key);
    if (entry) entry.count++;
    else attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  }
  return true;
}

/** Gives the attempt back after a successful sign-in; only failures count. */
export function releaseAttempt(keys: string[]): void {
  for (const key of keys) {
    const entry = attempts.get(key);
    if (!entry) continue;
    if (entry.count <= 1) attempts.delete(key);
    else entry.count--;
  }
}
