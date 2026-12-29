import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decode } from "@auth/core/jwt";

const SESSION_COOKIES = [
  "__Secure-authjs.session-token",
  "authjs.session-token",
];

/**
 * Cryptographically verifies the Auth.js JWT session cookie.
 * Presence alone is NOT trusted — a forged cookie must fail decode().
 */
async function hasValidSession(request: NextRequest): Promise<boolean> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return false;

  for (const name of SESSION_COOKIES) {
    const token = request.cookies.get(name)?.value;
    if (!token) continue;
    try {
      const decoded = await decode({ secret, salt: name, token });
      if (!decoded || !(decoded.id || decoded.sub)) continue;
      // jose validates exp during decrypt, but be explicit: reject expired.
      if (typeof decoded.exp === "number" && decoded.exp * 1000 <= Date.now()) {
        continue;
      }
      return true;
    } catch {
      // invalid/forged/expired token — try next candidate
    }
  }
  return false;
}

/**
 * The login page on the address the visitor used. Behind Tailscale the app
 * itself only sees "localhost", so prefer the proxy's forwarded headers.
 */
function loginUrl(request: NextRequest): URL {
  const first = (name: string) => request.headers.get(name)?.split(",")[0]?.trim();
  const host = first("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
  const proto = first("x-forwarded-proto") === "https" ? "https" : "http";
  return new URL("/login", `${proto}://${host}`);
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // /signout: delete ALL cookies and redirect to /login
  if (path === "/signout") {
    const response = NextResponse.redirect(loginUrl(request));
    for (const cookie of request.cookies.getAll()) {
      response.cookies.delete(cookie.name);
    }
    return response;
  }

  // /login and /api/auth/* need no session; everything else is protected below.
  if (path === "/login" || path.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  // Verify the session JWT — if missing or invalid, redirect to /login
  if (!(await hasValidSession(request))) {
    return NextResponse.redirect(loginUrl(request));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
