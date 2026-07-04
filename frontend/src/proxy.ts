import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ROUTE_ROLE_MAP: Record<string, string> = {
  "/admin":  "MANAGER",
  "/chef":   "CHEF",
  "/waiter": "WAITER",
};

// Decodes the JWT payload without verifying the signature.
// The signature is verified on every real API call by the backend JwtGuard —
// this decode is only used to extract the role for the redirect check.
function decodeJwtRole(token: string): string | null {
  try {
    const b64 = token.split(".")[1];
    if (!b64) return null;
    const json = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(json) as { role?: string; exp?: number };
    // Reject if token is past its expiry
    if (payload.exp && Date.now() / 1000 > payload.exp) return null;
    return payload.role ?? null;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const requiredRole = Object.entries(ROUTE_ROLE_MAP).find(([prefix]) =>
    pathname.startsWith(prefix),
  )?.[1];

  if (!requiredRole) return NextResponse.next();

  const token = request.cookies.get("dineai_token")?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const role = decodeJwtRole(token);
  if (role !== requiredRole) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/chef/:path*", "/waiter/:path*"],
};
