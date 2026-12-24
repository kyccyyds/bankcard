import { uploadName } from "./upload-name";

export function sessionDuration(value: unknown) {
  const minutes = Number(value);
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440 ? minutes : 60;
}

export function retrySeconds(response: Response) {
  const seconds = Number(response.headers.get("Retry-After"));
  return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : 5;
}

export function renewalDelay(minutes: number) {
  return Math.min(300, minutes * 30);
}

export function postAuth(body: Record<string, unknown>) {
  return fetch("/api/auth", {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
}

// A login page or a proxy error returned with HTTP 200 must not close a draft
// or make the UI report a successful password change or logout.
export async function mutationResult(response: Response, url: string, operation?: string) {
  if (!response.ok && !(response.status === 409 && url === "/api/site-settings")) return null;
  if (response.redirected || response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return null;
  }
  const data = await response.json().catch(() => null);
  if (!data || typeof data !== "object" || Array.isArray(data) || data.error || data.ok === false) return null;
  if (url === "/api/auth") {
    return data.ok === true && data.action === operation ? data : null;
  }
  if (url === "/api/site-settings") {
    return Array.isArray(data.allowedOrigins) && data.allowedOrigins.every((v: unknown) => typeof v === "string") ? data : null;
  }
  if (url === "/api/upload") {
    if (typeof data.filename !== "string" || !uploadName.test(data.filename)) return null;
    return data.url === "/img/card/" + data.filename || data.url === "/img/logo/" + data.filename ? data : null;
  }
  if (operation === "DELETE" || operation === "PATCH") return data.ok === true ? data : null;
  if (!Number.isSafeInteger(data.id) || data.id < 1 || typeof data.updatedAt !== "string" ||
      !Number.isFinite(Date.parse(data.updatedAt))) return null;
  if (operation === "PUT" && !url.endsWith("/" + data.id)) return null;
  return data;
}

export async function checkSession(initial: boolean, signal: AbortSignal) {
  try {
    const response = await fetch("/api/auth", {
      method: initial ? "GET" : "PATCH",
      redirect: "error",
      credentials: "include",
      cache: "no-store",
      signal,
    });
    if (response.status === 401) return { state: "expired" } as const;
    if (response.ok) {
      // Renew promptly on page load in case the existing cookie is about to expire.
      const data = await response.json();
      if (initial ? data.valid !== true :
        !Number.isInteger(data.duration) || data.duration < 1 || data.duration > 1440) {
        return { state: "retry", delay: 5 } as const;
      }
      const delay = initial ? 0 : renewalDelay(sessionDuration(data.duration));
      return { state: "valid", delay } as const;
    }
    return { state: "retry", delay: retrySeconds(response) } as const;
  } catch {
    return { state: "retry", delay: 5 } as const;
  }
}
