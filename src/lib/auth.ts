import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { authConfig } from "@/lib/auth.config";
import { clientIp, releaseAttempt, reserveAttempt, type AttemptKey } from "@/lib/loginLimit";

/** Thrown when an address or account has too many recent failed sign-ins. */
class TooManyAttemptsError extends CredentialsSignin {
  override code = "rate_limited";
}

const credentialsSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(72),
});

const codeSchema = z
  .string()
  .trim()
  .min(1)
  .max(32)
  .regex(/^[A-Za-z0-9-]+$/, "Invalid code");

// Constant-time defense against user enumeration: when no user/hash is
// found we still run a bcrypt comparison against this dummy hash.
let dummyHashPromise: Promise<string> | null = null;
async function timingSafeDummyCompare(password: string): Promise<void> {
  if (!dummyHashPromise) {
    dummyHashPromise = bcrypt.hash("campusos-timing-safe-dummy", 12);
  }
  await bcrypt.compare(password, await dummyHashPromise);
}

type RawCredentials = Partial<Record<string, unknown>>;

/** Decides both how to check a sign-in and which limits apply to it. */
function isCodeLogin(raw: RawCredentials): raw is RawCredentials & { code: string } {
  return typeof raw.code === "string" && raw.code !== "";
}

async function verifyCredentials(raw: RawCredentials) {
  // Code-based login: find user associated with this code
  if (isCodeLogin(raw)) {
    const parsedCode = codeSchema.safeParse(raw.code);
    if (!parsedCode.success) return null;
    const code = parsedCode.data.toUpperCase();

    const inviteCode = await prisma.inviteCode.findUnique({
      where: { code },
      include: { user: true },
    });
    if (!inviteCode || !inviteCode.user) return null;

    // Enforce expiration when set.
    if (inviteCode.expiresAt && inviteCode.expiresAt <= new Date()) {
      return null;
    }

    const u = inviteCode.user;
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      image: u.image ?? undefined,
      role: u.role,
    };
  }

  // Email + password login (admin)
  const parsed = credentialsSchema.safeParse(raw);
  if (!parsed.success) return null;

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (!user) {
    await timingSafeDummyCompare(password);
    return null;
  }
  if (!user.passwordHash) {
    // Accounts created via invite codes have no password.
    await timingSafeDummyCompare(password);
    return null;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image ?? undefined,
    role: user.role,
  };
}

// Cached per-request so a single page render (which may call auth() from the
// layout and again from a component) triggers ONE user query, not several.
const loadFreshUser = cache((id: string) =>
  prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, image: true, role: true },
  }),
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    // Re-read the user from the DB on every auth() call so deleted or
    // demoted users cannot keep acting on a stale JWT.
    async session({ session, token }) {
      if (!session.user) return session;
      const id =
        (token.id as string | undefined) ?? (token.sub as string | undefined);
      if (!id) {
        session.user.id = "";
        return session;
      }
      const dbUser = await loadFreshUser(id);
      if (!dbUser) {
        // User was deleted — invalidate identity so consumers treat this
        // session as signed out.
        session.user.id = "";
        return session;
      }
      session.user.id = dbUser.id;
      session.user.name = dbUser.name;
      session.user.email = dbUser.email;
      session.user.image = dbUser.image;
      session.user.role = dbUser.role;
      return session;
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        code: { label: "Code", type: "text" },
      },
      authorize: async (raw, request) => {
        if (!raw) return null;

        // Direct POSTs to /api/auth/callback/credentials also land here, so
        // the limit can't be bypassed by skipping the login form.
        const ip = clientIp(request.headers);
        const keys: AttemptKey[] = isCodeLogin(raw)
          ? [{ limit: "codeIp", id: ip }, { limit: "codeSite", id: "all" }]
          : [{ limit: "ip", id: ip }];
        if (typeof raw.email === "string") {
          keys.push({ limit: "email", id: raw.email.toLowerCase().slice(0, 254) });
        }
        if (!reserveAttempt(keys)) throw new TooManyAttemptsError();

        const user = await verifyCredentials(raw);
        if (user) releaseAttempt(keys);
        return user;
      },
    }),
  ],
});
