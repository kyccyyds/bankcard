import { z } from "zod";

// One reverse proxy must append or overwrite X-Forwarded-For and protect the Node port.
const ipAddress = z.union([z.ipv4(), z.ipv6()]);

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  const ip = forwarded || headers.get("x-real-ip")?.trim();
  return ipAddress.safeParse(ip).data ?? "unknown";
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const store = new Map<string, RateLimitEntry>();

// Clean up expired entries periodically
let lastCleanup = Date.now();
const CLEANUP_INTERVAL = 60_000; // 1 minute

function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  for (const [key, entry] of store) {
    if (now > entry.resetTime) store.delete(key);
  }
}

export interface RateLimitConfig {
  bucket: string;
  windowMs: number;
  maxRequests: number;
}

export function checkRateLimit(
  ip: string,
  config: RateLimitConfig
): { allowed: boolean; remaining: number; retryAfter: number } {
  cleanup();

  const now = Date.now();
  const key = `${config.bucket}:${ip}`;
  const entry = store.get(key);

  if (!entry || now >= entry.resetTime) {
    store.set(key, { count: 1, resetTime: now + config.windowMs });
    return { allowed: true, remaining: config.maxRequests - 1, retryAfter: 0 };
  }

  if (entry.count >= config.maxRequests) {
    const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
    return { allowed: false, remaining: 0, retryAfter };
  }

  entry.count++;
  return { allowed: true, remaining: config.maxRequests - entry.count, retryAfter: 0 };
}

// Preset configs
export const RATE_LIMITS = {
  // General API: 120 req/min
  general: { bucket: "general", windowMs: 60_000, maxRequests: 120 },
  // Auth-sensitive: 10 req/min
  authCheck: { bucket: "authCheck", windowMs: 60_000, maxRequests: 10 },
  authRenew: { bucket: "authRenew", windowMs: 60_000, maxRequests: 30 },
  authLogout: { bucket: "authLogout", windowMs: 60_000, maxRequests: 10 },
  auth: { bucket: "auth", windowMs: 60_000, maxRequests: 10 },
  // Mutations (POST/PUT/DELETE): 30 req/min
  mutation: { bucket: "mutation", windowMs: 60_000, maxRequests: 30 },
} as const;
