import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";
import { getSiteSettings } from "./site-settings";
import { getClientIp } from "./rate-limit";

vi.mock("./site-settings", () => ({ getSiteSettings: vi.fn() }));
afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

it("uses the current allowlist and rejects cross-origin access when storage fails", () => {
  const send = (origin: string) => proxy(new NextRequest("https://cards.test/api/cards", {
    method: "OPTIONS", headers: { origin, host: "cards.test" },
  }));
  const settings = vi.mocked(getSiteSettings);
  settings.mockReturnValue({ allowedOrigins: ["https://viewer.test"] });
  const allowed = send("https://viewer.test");
  expect(allowed.status).toBe(204);
  expect(allowed.headers.get("access-control-allow-origin")).toBe("https://viewer.test");
  expect(allowed.headers.get("vary")).toContain("Origin");
  settings.mockReturnValue({ allowedOrigins: [] });
  expect(send("https://viewer.test").status).toBe(403);
  expect(send("http://cards.test").status).toBe(403);
  settings.mockImplementation(() => { throw new Error("unavailable"); });
  expect(send("https://viewer.test").status).toBe(403);
  expect(send("https://cards.test").status).toBe(204);
});

it("isolates auth checks and auth submissions from reads and mutations", () => {
  vi.useFakeTimers();
  const send = (path: string, method: string) => proxy(new NextRequest("http://localhost/api/" + path, {
    method, headers: { "x-forwarded-for": "192.0.2.10" },
  }));
  for (let i = 0; i < 10; i++) {
    expect(send("cards", "GET").status).toBe(200);
    expect(send("cards", "PATCH").status).toBe(200);
    expect(send("auth", "GET").status).toBe(200);
  }
  for (let i = 0; i < 30; i++) expect(send("auth", "PATCH").status).toBe(200);
  expect(send("auth", "PATCH").status).toBe(429);
  for (let i = 0; i < 10; i++) expect(send("auth", "POST").status).toBe(200);
  expect(send("auth", "POST").status).toBe(429);
  expect(send("auth", "DELETE").status).toBe(200);
  const limited = send("auth", "GET");
  expect(limited.status).toBe(429);
  expect(limited.headers.get("retry-after")).toBe("60");
  vi.advanceTimersByTime(60_000);
  expect(send("auth", "GET").status).toBe(200);
});

it("uses the last proxy-appended address, or the real IP when forwarding is absent", () => {
  expect(getClientIp(new Headers({ "x-forwarded-for": "192.0.2.1, 192.0.2.2" }))).toBe("192.0.2.2");
  expect(getClientIp(new Headers({ "x-real-ip": "2001:db8::1" }))).toBe("2001:db8::1");
  expect(getClientIp(new Headers({ "x-forwarded-for": "invalid" }))).toBe("unknown");
  expect(getClientIp(new Headers())).toBe("unknown");
});
