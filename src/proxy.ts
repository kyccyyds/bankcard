import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp, RATE_LIMITS, type RateLimitConfig } from "@/lib/rate-limit";
import { getSiteSettings } from "@/lib/site-settings";
import { originSchema } from "@/lib/schemas";

function isAllowed(request: NextRequest, origin: string): boolean {
  if (!origin) return true;
  const parsed = originSchema.safeParse(origin);
  if (!parsed.success || parsed.data !== origin) return false;
  const host = request.headers.get("host") ?? request.nextUrl.host;
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const scheme = protocol === "https" || protocol === "http" ? protocol + ":" : request.nextUrl.protocol;
  if (origin === scheme + "//" + host.toLowerCase()) return true;
  // Read the same atomically replaced file in every worker. An unreadable file
  // must never permit a cross-origin request, or block same-origin recovery.
  try {
    return getSiteSettings().allowedOrigins.includes(origin);
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const headers = new Headers();

  // Security headers
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("X-DNS-Prefetch-Control", "on");
  if (process.env.NODE_ENV === "production") {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  const scriptSrc = process.env.NODE_ENV === "development"
    ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self' 'unsafe-inline'";
  headers.set(
    "Content-Security-Policy",
    request.nextUrl.pathname.toLowerCase().endsWith(".svg")
      ? "default-src 'none'; style-src 'unsafe-inline'; sandbox"
      : `default-src 'self'; script-src ${scriptSrc}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`
  );

  // CORS for API routes
  if (request.nextUrl.pathname.startsWith("/api/")) {
    const origin = request.headers.get("origin") ?? "";
    headers.append("Vary", "Origin");
    if (!isAllowed(request, origin)) {
      return NextResponse.json({ error: "Forbidden: origin not allowed" }, { status: 403, headers });
    }
    if (origin) {
      headers.set("Access-Control-Allow-Origin", origin);
      headers.set("Access-Control-Allow-Credentials", "true");
      headers.set("Access-Control-Expose-Headers", "Retry-After, X-RateLimit-Remaining");
    }
    // Rate limiting
    const ip = getClientIp(request.headers);
    const pathname = request.nextUrl.pathname;
    const method = request.method;

    // Skip preflight requests.
    if (method !== "OPTIONS") {
      let limitConfig: RateLimitConfig = RATE_LIMITS.general;
      if (pathname.startsWith("/api/auth")) {
        if (method === "GET") limitConfig = RATE_LIMITS.authCheck;
        else if (method === "PATCH") limitConfig = RATE_LIMITS.authRenew;
        else if (method === "DELETE") limitConfig = RATE_LIMITS.authLogout;
        else limitConfig = RATE_LIMITS.auth;
      } else if (method !== "GET") {
        limitConfig = RATE_LIMITS.mutation;
      }

      const { allowed, remaining, retryAfter } = checkRateLimit(ip, limitConfig);
      if (!allowed) {
        headers.set("Retry-After", String(retryAfter));
        headers.set("X-RateLimit-Remaining", "0");
        return NextResponse.json({ error: "Too many requests" }, { status: 429, headers });
      }
      headers.set("X-RateLimit-Remaining", String(remaining));
    }

    headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Record-Version");
    headers.set("Access-Control-Max-Age", "86400");

    // Handle preflight requests
    if (request.method === "OPTIONS") {
      return new NextResponse(null, { status: 204, headers });
    }
  }

  // Block access to sensitive files (exact segment matching to avoid false positives)
  const pathname = request.nextUrl.pathname;
  const segments = pathname.split("/").filter(Boolean);
  const blockedSegments = [".env", ".git", "node_modules", ".admin-password", ".auth", "site-settings.json"];
  const blockedExact = ["/prisma/dev.db"];
  if (
    segments.some(s => blockedSegments.includes(s)) ||
    blockedExact.some(p => pathname === p || pathname.endsWith(p))
  ) {
    return new NextResponse(null, { status: 404 });
  }

  return NextResponse.next({ headers });
}

export const config = {
  matcher: [
    "/api/:path*",
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
