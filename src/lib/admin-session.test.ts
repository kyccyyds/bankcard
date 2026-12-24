import { afterEach, describe, expect, it, vi } from "vitest";
import { checkSession, mutationResult, sessionDuration } from "./admin-session";

afterEach(() => vi.unstubAllGlobals());

it("requires a matching response before reporting an admin action as successful", async () => {
  const logout = { ok: true, action: "logout" };
  expect(await mutationResult(Response.json(logout), "/api/auth", "logout")).toEqual(logout);
  expect(await mutationResult(Response.json(logout), "/api/auth", "change-password")).toBeNull();
  expect(await mutationResult(new Response("Sign in"), "/api/auth", "logout")).toBeNull();
  expect(await mutationResult(Response.json({ message: "Error" }), "/api/banks/1", "DELETE")).toBeNull();
  expect(await mutationResult(Response.json({}), "/api/cards", "POST")).toBeNull();
  expect(await mutationResult(Response.json({ allowedOrigins: [null] }), "/api/site-settings")).toBeNull();
  expect(await mutationResult(Response.json({ allowedOrigins: [] }, { status: 409 }), "/api/site-settings"))
    .toEqual({ allowedOrigins: [] });
});

it("rejects stale or malformed record replies and unrelated upload addresses", async () => {
  const card = { id: 3, updatedAt: "2026-01-02T03:04:05.000Z" };
  const edit = (body: object) => mutationResult(Response.json(body), "/api/cards/3", "PUT");
  expect(await edit(card)).toEqual(card);
  expect(await edit({ ...card, id: 4 })).toBeNull();
  expect(await edit({ ...card, updatedAt: "invalid" })).toBeNull();
  const filename = "upload-00000000-0000-4000-8000-000000000000.png";
  const upload = (url: string) => mutationResult(Response.json({ filename, url }), "/api/upload", "POST");
  expect(await upload("/img/card/" + filename)).toMatchObject({ filename });
  expect(await upload("https://other.example/" + filename)).toBeNull();
  expect(await upload("/img/card/unrelated.png")).toBeNull();
});

it.each([-1, 0, 1441])("does not accept invalid renewal durations (%s)", async duration => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ duration })));
  expect(await checkSession(false, new AbortController().signal)).toEqual({ state: "retry", delay: 5 });
});

describe.each([true, false])("session check (initial: %s)", initial => {
  const signal = new AbortController().signal;

  it("treats only 401 as an expired session", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 429, headers: { "Retry-After": "42" } }))
      .mockRejectedValueOnce(new TypeError("Offline"));
    vi.stubGlobal("fetch", fetch);
    expect(await checkSession(initial, signal)).toEqual({ state: "expired" });
    expect(await checkSession(initial, signal)).toEqual({ state: "retry", delay: 5 });
    expect(await checkSession(initial, signal)).toEqual({ state: "retry", delay: 42 });
    expect(await checkSession(initial, signal)).toEqual({ state: "retry", delay: 5 });
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("uses the server duration for renewals", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ valid: true, duration: 1 }));
    vi.stubGlobal("fetch", fetch);
    expect(await checkSession(initial, signal)).toEqual({ state: "valid", delay: initial ? 0 : 30 });
    const options = fetch.mock.calls[0][1];
    expect(options.method).toBe(initial ? "GET" : "PATCH");
    expect(options.body).toBeUndefined();
  });

  it("does not accept unrelated HTTP 200 responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({})));
    expect(await checkSession(initial, signal)).toEqual({ state: "retry", delay: 5 });
  });
});

it("ignores invalid locally stored session preferences", () => {
  for (const value of [null, "", "-1", "1441", "30abc", 0.5]) expect(sessionDuration(value)).toBe(60);
  expect(sessionDuration("1440")).toBe(1440);
});
