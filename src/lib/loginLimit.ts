/**
 * Limits failed sign-ins and AI questions. Kept in memory because CampusOS runs as a single
 * process on one machine; counts reset when the app restarts.
 */
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const MAX_KEYS = 10_000;

const LIMITS = {
  // Passwords. An account gets more tries than an address, so a stranger who
  // knows an email cannot easily lock its owner out.
  ip: { max: 20, windowMs: 15 * MINUTE },
  email: { max: 100, windowMs: 15 * MINUTE },
  // Access codes are only 4 numbers, so guessing must be very slow, both per
  // address and for the whole site (many addresses guessing together).
  codeIp: { max: 15, windowMs: 6 * HOUR },
  codeSite: { max: 200, windowMs: 24 * HOUR },
  // AI questions per person, so one classmate can't use up the free plan.
  ask: { max: 15, windowMs: 24 * HOUR },
  // Photos use much more of the free plan. They also count as a question.
  askPhoto: { max: 5, windowMs: 24 * HOUR },
} as const;

export type AttemptKey = { limit: keyof typeof LIMITS; id: string };
type Entry = { count: number; resetAt: number };

// Next.js can load this module more than once (pages and API routes), so the
// counts live on globalThis to be shared.
const store = globalThis as unknown as { loginAttempts?: Map<string, Entry> };
const attempts = (store.loginAttempts ??= new Map<string, Entry>());

const keyOf = (k: AttemptKey) => `${k.limit}:${k.id}`;

/**
 * The address to count against. Tailscale overwrites X-Forwarded-For with the
 * real visitor, so only trust that; other headers can be faked by the visitor.
 */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}

/**
 * Counts an attempt before credentials are checked, so parallel guesses can't
 * slip past. Returns false when any key is already at its limit.
 */
export function reserveAttempt(keys: AttemptKey[]): boolean {
  const now = Date.now();
  if (attempts.size > MAX_KEYS) {
    for (const [key, entry] of attempts) {
      if (entry.resetAt <= now) attempts.delete(key);
    }
  }

  const live = (k: AttemptKey) => {
    const entry = attempts.get(keyOf(k));
    return entry && entry.resetAt > now ? entry : undefined;
  };
  if (keys.some((k) => (live(k)?.count ?? 0) >= LIMITS[k.limit].max)) return false;

  for (const k of keys) {
    const entry = live(k);
    if (entry) entry.count++;
    else attempts.set(keyOf(k), { count: 1, resetAt: now + LIMITS[k.limit].windowMs });
  }
  return true;
}

/** Gives the attempt back after a successful sign-in; only failures count. */
export function releaseAttempt(keys: AttemptKey[]): void {
  for (const k of keys) {
    const entry = attempts.get(keyOf(k));
    if (!entry) continue;
    if (entry.count <= 1) attempts.delete(keyOf(k));
    else entry.count--;
  }
}
