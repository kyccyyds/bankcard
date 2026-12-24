import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { beforeEach, expect, it, vi } from "vitest";
import { writeFile } from "node:fs/promises";
import { requireAuth } from "@/lib/api-auth";
import { POST } from "./route";

vi.mock("node:fs/promises", () => ({ mkdir: vi.fn(), writeFile: vi.fn() }));
vi.mock("@/lib/api-auth", async original => ({
  ...await original<typeof import("@/lib/api-auth")>(),
  requireAuth: vi.fn(() => null),
}));
beforeEach(() => vi.clearAllMocks());

const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="16"><rect width="10" height="4"/></svg>';

function upload(file: File, type = "logo") {
  const body = new FormData();
  body.set("type", type);
  body.set("filename", "bank");
  body.set("file", file);
  return POST(new NextRequest("http://localhost/api/upload", { method: "POST", body }));
}

it("checks authentication before parsing uploads", async () => {
  vi.mocked(requireAuth).mockReturnValueOnce(NextResponse.json({}, { status: 401 }));
  expect((await upload(new File([], "test"))).status).toBe(401);
  expect(writeFile).not.toHaveBeenCalled();
});

it("does not publish a decoded image if the session was revoked during upload", async () => {
  vi.mocked(requireAuth).mockReturnValueOnce(null).mockReturnValueOnce(NextResponse.json({}, { status: 401 }));
  const file = new File([svg], "logo.svg", { type: "image/svg+xml" });
  expect((await upload(file)).status).toBe(401);
  expect(writeFile).not.toHaveBeenCalled();
});

it("rasterizes SVG logos and assigns a different file for each upload", async () => {
  const file = new File([svg], "logo.svg", { type: "image/svg+xml" });
  const first = await upload(file);
  const second = await upload(file);
  expect(first.status).toBe(200);
  const { url } = await first.json();
  expect(url).toMatch(/^\/img\/logo\/upload-[\da-f-]+\.png$/);
  expect((await second.json()).url).not.toBe(url);
  const [, bytes, options] = vi.mocked(writeFile).mock.calls[0];
  expect(options).toEqual({ flag: "wx" });
  expect((await sharp(bytes as Buffer).metadata()).format).toBe("png");
});

it.each(["jpeg", "png", "webp"] as const)("validates and saves %s card images by decoded format", async format => {
  const image = await sharp({ create: { width: 10, height: 10, channels: 3, background: "blue" } })
    .toFormat(format).withMetadata().toBuffer();
  const file = new File([new Uint8Array(image)], "front", { type: "image/" + format });
  const response = await upload(file, "card");
  expect(response.status).toBe(200);
  const expected = format === "jpeg" ? "jpg" : format;
  expect((await response.json()).url.endsWith("." + expected)).toBe(true);
  const stored = vi.mocked(writeFile).mock.calls[0][1] as Buffer;
  expect((await sharp(stored).metadata()).exif).toBeUndefined();
});

it("rejects mismatched content, invalid type, corrupt and oversized images", async () => {
  expect((await upload(new File([svg], "logo.png", { type: "image/png" }))).status).toBe(400);
  expect((await upload(new File([svg], "logo.svg", { type: "image/svg+xml" }), "other")).status).toBe(400);
  expect((await upload(new File(["unreadable"], "bad.jpg", { type: "image/jpeg" }))).status).toBe(400);
  const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "card.png", { type: "image/png" });
  expect((await upload(big)).status).toBe(413);
  expect(writeFile).not.toHaveBeenCalled();
});
