import { scryptSync } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthStore } from "@/lib/auth";
import { parseAuthenticatedBody, requireAuth } from "@/lib/api-auth";
import { siteSettingsSchema } from "@/lib/schemas";
import { DELETE, GET, PATCH, POST } from "./route";

let root: string;
let store: AuthStore;
vi.mock("@/lib/auth", async (original) => ({
  ...await original<typeof import("@/lib/auth")>(),
  get auth() { return store; },
}));

const password = "test-only-password";
const hash = "salt:" + scryptSync(password, "salt", 64).toString("hex");
const ip = "192.0.2.1";

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "bankcard-auth-"));
  writeFileSync(join(root, ".admin-password"), hash);
  store = new AuthStore(root);
  vi.useFakeTimers({ toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  store.close();
  rmSync(root, { recursive: true, force: true });
});

function request(token = "", body?: object, headers: Record<string, string> = {}) {
  return new NextRequest("http://localhost/api/auth", {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", "x-forwarded-for": ip, cookie: "session_token=" + token, ...headers },
    body: JSON.stringify(body),
  });
}

async function login(duration?: number) {
  const res = await POST(request("", { action: "login", password, duration }));
  expect(res.status).toBe(200);
  const cookie = res.cookies.get("session_token")!;
  expect(cookie).toMatchObject({
    maxAge: (duration ?? 60) * 60, httpOnly: true, sameSite: "strict", path: "/",
  });
  return cookie.value;
}

describe("admin sessions", () => {
  it("holds an interprocess writer lock for the entire verified operation and releases it on error", async () => {
    const token = await login();
    const probe = () => {
      const child = spawnSync(process.execPath, ["-e", `
        const db = require("better-sqlite3")(process.argv[1], { fileMustExist: true, timeout: 0 });
        try {
          db.transaction(() => {}).immediate();
          process.stdout.write("acquired");
        } catch (error) {
          if (error.code !== "SQLITE_BUSY") throw error;
          process.stdout.write("busy");
        } finally {
          db.close();
        }
      `, join(root, ".auth", "sessions.sqlite")], { encoding: "utf8", windowsHide: true, timeout: 5000 });
      expect(child.status, child.stderr).toBe(0);
      return child.stdout;
    };
    expect(store.withVerifiedSession(token, probe)).toBe("busy");
    expect(() => store.withVerifiedSession(token, () => { throw new Error("write failed"); })).toThrow("write failed");
    expect(probe()).toBe("acquired");
    store.logout(token);
    expect(store.withVerifiedSession(token, () => "unexpected")).toBeUndefined();
  }, 15000);

  it("cannot restore a logged-out session by restoring a temporarily unavailable credential", async () => {
    const token = await login();
    const file = join(root, ".admin-password");
    writeFileSync(file, "");
    expect(DELETE(request(token)).status).toBe(200);
    store.close();
    writeFileSync(file, hash);
    expect((await GET(request(token))).status).toBe(401);
    expect(PATCH(request(token)).status).toBe(401);
  });

  it("rechecks a session revoked while reading an authenticated JSON body", async () => {
    const token = await login();
    const pending = parseAuthenticatedBody(request(token, { allowedOrigins: [] }), siteSettingsSchema);
    DELETE(request(token));
    expect((await pending).error?.status).toBe(401);
  });

  it("rejects a cancelled request even with an active session", async () => {
    const token = await login();
    const controller = new AbortController();
    const cancelled = new NextRequest(request(token), { signal: controller.signal });
    controller.abort();
    expect(requireAuth(cancelled)?.status).toBe(400);
  });

  it("fails closed when the password file is empty even if the environment is configured", async () => {
    const token = await login();
    vi.stubEnv("ADMIN_PASSWORD_HASH", hash);
    writeFileSync(join(root, ".admin-password"), "  ");
    expect((await GET(request(token))).status).toBe(401);
    expect(PATCH(request(token)).status).toBe(401);
    expect((await POST(request("", { action: "login", password }))).status).toBe(503);
  });

  it("does not create credentials or trigger lockout when configuration is missing", async () => {
    const file = join(root, ".admin-password");
    rmSync(file);
    vi.stubEnv("ADMIN_PASSWORD_HASH", "");
    for (let i = 0; i < 6; i++) {
      const result = await POST(request("", { action: "login", password }));
      expect(result.status).toBe(503);
    }
    expect(existsSync(file)).toBe(false);
    vi.stubEnv("ADMIN_PASSWORD_HASH", hash);
    await login();
  });

  it("rejects non-JSON and oversized requests before checking credentials", async () => {
    const body = { action: "login", password };
    const plain = await POST(request("", body, { "content-type": "text/plain" }));
    expect(plain.status).toBe(415);
    const large = await POST(request("", { ...body, padding: " ".repeat(256 * 1024) }));
    expect(large.status).toBe(413);
  });

  it("renews the original duration and revokes it via the dedicated methods", async () => {
    expect(PATCH(request()).status).toBe(401);
    const token = await login(7);
    vi.advanceTimersByTime(6 * 60_000);
    const refresh = PATCH(request(token));
    expect(refresh.cookies.get("session_token")?.maxAge).toBe(420);
    vi.advanceTimersByTime(2 * 60_000);
    expect(requireAuth(request(token))).toBeNull();
    expect(DELETE(request(token)).cookies.get("session_token")?.value).toBe("");
    expect(PATCH(request(token)).status).toBe(401);
  });

  it("rejects null characters without silently changing a password", async () => {
    const response = await POST(request("", { action: "login", password: password + "\0" }));
    expect(response.status).toBe(400);
    const token = await login();
    const change = { action: "change-password", currentPassword: password, newPassword: "new-password\0" };
    expect((await POST(request(token, change))).status).toBe(400);
    expect(store.verify(token)).toBe(true);
  });

  it.each([undefined, 1, 1440])("renews the cookie and server deadline together (%s min)", async duration => {
    const token = await login(duration);
    const ttl = (duration ?? 60) * 60;
    vi.advanceTimersByTime(ttl * 1000 - 1);
    const res = await POST(request(token, { action: "refresh" }));
    expect(res.cookies.get("session_token")).toMatchObject({
      value: token, maxAge: ttl, httpOnly: true, sameSite: "strict", path: "/",
    });
    vi.advanceTimersByTime(ttl * 1000 - 1);
    expect(requireAuth(request(token))).toBeNull();
    vi.advanceTimersByTime(1);
    expect((await GET(request(token))).status).toBe(401);
    expect((await POST(request(token, { action: "refresh" }))).status).toBe(401);
    expect(requireAuth(request(token))?.status).toBe(401);
  });

  it.each([0, -1, 1.5, 1441, "NaN", true, null])("rejects invalid duration %s", async duration => {
    for (const action of ["login", "refresh"]) {
      expect((await POST(request("", { action, password, duration }))).status).toBe(400);
    }
  });

  it("does not issue a cookie for an unrelated bearer token", async () => {
    const token = await login();
    const res = await POST(request("another", { action: "refresh", duration: 1 }, {
      authorization: "Bearer " + token,
    }));
    expect(res.status).toBe(200);
    expect(res.headers.has("set-cookie")).toBe(false);
    vi.advanceTimersByTime(60_000);
    expect(store.verify(token)).toBe(false);
  });

  it("survives reopening and shares logout with other connections", async () => {
    const token = await login();
    store.close();
    store = new AuthStore(root);
    const other = new AuthStore(root);
    try {
      expect((await GET(request(token))).status).toBe(200);
      expect(other.verify(token)).toBe(true);
      const res = await POST(request(token, { action: "logout" }));
      expect(res.cookies.get("session_token")?.value).toBe("");
      expect(other.refresh(token)).toBeUndefined();
      expect(other.verify(token)).toBe(false);
    } finally {
      other.close();
    }
  });

  it("requires a live session and current password, then revokes every session", async () => {
    const one = await login();
    const two = await login();
    const change = { action: "change-password", currentPassword: password, newPassword: "updated-test-password" };
    expect((await POST(request("", change))).status).toBe(401);
    expect((await POST(request(one, { ...change, currentPassword: "wrong" }))).status).toBe(400);
    const res = await POST(request(one, change));
    expect(res.status).toBe(200);
    expect(res.cookies.get("session_token")?.value).toBe("");
    store.close();
    expect(store.verify(one)).toBe(false);
    expect(store.verify(two)).toBe(false);
    expect(store.login(ip, password, 60)).not.toHaveProperty("token");
    expect(store.login(ip, change.newPassword, 60)).toHaveProperty("token");
  });

  it("limits current-password failures across restarts without blocking login or session renewal", async () => {
    const token = await login();
    const attempt = (currentPassword: string) => POST(request(token, {
      action: "change-password", currentPassword, newPassword: "changed-test-password",
    }));
    for (let i = 0; i < 4; i++) expect((await attempt("wrong")).status).toBe(400);
    store.close();
    const locked = await attempt("wrong");
    expect(locked.status).toBe(429);
    expect(locked.headers.get("retry-after")).toBe("900");
    await login();
    expect(PATCH(request(token)).status).toBe(200);
    vi.advanceTimersByTime(899_500);
    expect((await attempt(password)).headers.get("retry-after")).toBe("1");
    vi.advanceTimersByTime(500);
    expect((await attempt(password)).status).toBe(200);
  });

  it("rejects malformed UTF-8 and unpaired surrogates before password verification", async () => {
    const req = new NextRequest("http://localhost/api/auth", {
      method: "POST", headers: { "content-type": "application/json" },
      body: Buffer.concat([Buffer.from('{"action":"login","password":"'), Buffer.from([0xff]), Buffer.from('"}')]),
    });
    expect((await POST(req)).status).toBe(400);
    expect((await POST(request("", { action: "login", password: "a\ud800" }))).status).toBe(400);
    expect((await POST(request("", { action: "login", password: "valid🔑" }))).status).toBe(401);
  });

  it("counts failed attempts across restarts, with a fixed 15-minute cooldown per IP", async () => {
    const attempt = (password: string) => POST(request("", { action: "login", password }));
    for (let i = 0; i < 4; i++) expect((await attempt("wrong")).status).toBe(401);
    store.close();
    const locked = await attempt("wrong");
    expect(locked.status).toBe(429);
    expect(locked.headers.get("retry-after")).toBe("900");
    expect(store.login("192.0.2.2", password, 60)).toHaveProperty("token");
    vi.advanceTimersByTime(899_500);
    expect((await attempt(password)).headers.get("retry-after")).toBe("1");
    vi.advanceTimersByTime(500);
    expect((await attempt(password)).status).toBe(200);
  });

  it("clears previous failures on success", async () => {
    for (let i = 0; i < 4; i++) store.login(ip, "wrong", 60);
    await login();
    expect(store.login(ip, "wrong", 60)).toEqual({ retryAfter: 0 });
  });
});
