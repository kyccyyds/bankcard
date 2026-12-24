import { readFileSync, renameSync, rmSync, writeFileSync } from "fs";
import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { auth } from "@/lib/auth";
import { GET, PATCH } from "./route";

vi.mock("fs", () => ({
  readFileSync: vi.fn(), writeFileSync: vi.fn(), renameSync: vi.fn(), rmSync: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: {
  verify: (token: string) => token === "fixture",
  withVerifiedSession: vi.fn((token: string, work: () => unknown) => token === "fixture" ? work() : undefined),
} }));

const origins = ["https://viewer.example"];
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(readFileSync).mockReturnValue(JSON.stringify({ allowedOrigins: origins, other: "preserved" }));
});

function patch(body: object) {
  return PATCH(new NextRequest("http://localhost/api/site-settings", {
    method: "PATCH", headers: { "Content-Type": "application/json", cookie: "session_token=fixture" },
    body: JSON.stringify(body),
  }));
}

it("does not restore a revoked origin from a stale tab, and returns only the current list", async () => {
  const previousOrigins = [...origins, "https://old.example"];
  const res = await patch({ allowedOrigins: previousOrigins, previousOrigins });
  expect(res.status).toBe(409);
  expect(await res.json()).toEqual({ allowedOrigins: origins });
  expect(writeFileSync).not.toHaveBeenCalled();
  expect(renameSync).not.toHaveBeenCalled();
});

it("compares normalized origins and never persists the conflict check itself", async () => {
  const res = await patch({ previousOrigins: ["https://Viewer.example:443/"], allowedOrigins: [] });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ allowedOrigins: [] });
  expect(JSON.parse(String(vi.mocked(writeFileSync).mock.calls[0][1]))).toEqual({ allowedOrigins: [], other: "preserved" });
  expect(renameSync).toHaveBeenCalledOnce();
});

it("refuses to overwrite the file without an explicit list and previous snapshot", async () => {
  expect((await patch({})).status).toBe(400);
  expect((await patch({ allowedOrigins: [] })).status).toBe(428);
  expect(writeFileSync).not.toHaveBeenCalled();
});

it("reads and publishes the snapshot inside one verified operation", async () => {
  const sequence: string[] = [];
  vi.mocked(auth.withVerifiedSession).mockImplementationOnce((_token, work) => {
    sequence.push("begin");
    const result = work();
    sequence.push("end");
    return result;
  });
  vi.mocked(readFileSync).mockImplementationOnce(() => {
    sequence.push("read");
    return JSON.stringify({ allowedOrigins: origins });
  });
  vi.mocked(renameSync).mockImplementationOnce(() => { sequence.push("replace"); });
  expect((await patch({ allowedOrigins: [], previousOrigins: origins })).status).toBe(200);
  expect(sequence).toEqual(["begin", "read", "replace", "end"]);
});

it("does not write after a queued session expires or a lock times out", async () => {
  const body = { previousOrigins: origins, allowedOrigins: [] };
  vi.mocked(auth.withVerifiedSession).mockReturnValueOnce(undefined);
  expect((await patch(body)).status).toBe(401);
  vi.mocked(auth.withVerifiedSession).mockImplementationOnce(() => { throw new Error("database busy"); });
  const response = await patch(body);
  expect(response.status).toBe(503);
  expect(response.headers.get("retry-after")).toBe("5");
  expect(writeFileSync).not.toHaveBeenCalled();
});

it("keeps invalid files untouched and cleans up a failed replacement", async () => {
  const body = { previousOrigins: origins, allowedOrigins: [] };
  vi.mocked(readFileSync).mockReturnValueOnce("{").mockReturnValueOnce("{");
  expect((await GET()).status).toBe(503);
  expect((await patch(body)).status).toBe(503);
  expect(writeFileSync).not.toHaveBeenCalled();
  vi.mocked(renameSync).mockImplementationOnce(() => { throw new Error("rename failed"); });
  expect((await patch(body)).status).toBe(503);
  expect(rmSync).toHaveBeenCalledWith(vi.mocked(writeFileSync).mock.calls[0][0], { force: true });
});
