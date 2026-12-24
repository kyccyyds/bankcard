import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { readBody, requireAuth } from "@/lib/api-auth";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const FORM_OVERHEAD = 64 * 1024;
const formats = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpeg"],
  ["image/webp", "webp"],
  ["image/svg+xml", "svg"],
]);

async function decode(file: File) {
  const format = formats.get(file.type);
  if (!format) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  // Reject mismatched formats before invoking a decoder, then check metadata too.
  if (format === "jpeg" && bytes.readUInt16BE() !== 0xffd8) return null;
  if (format === "png" && bytes.readUInt32BE() !== 0x89504e47) return null;
  if (format === "webp" && (bytes.toString("ascii", 0, 4) !== "RIFF" ||
      bytes.toString("ascii", 8, 12) !== "WEBP")) return null;
  if (format === "svg") {
    const svg = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!/^\s*<(?:svg\b|\?xml\b|!--)/i.test(svg) || /<!DOCTYPE|<!ENTITY/i.test(svg)) return null;
  }
  const image = sharp(bytes, {
    limitInputPixels: 40_000_000,
    density: format === "svg" ? 144 : undefined,
    failOn: "error",
  });
  const metadata = await image.metadata();
  if (metadata.format !== format || (metadata.pages ?? 1) > 1) return null;

  // Apply EXIF orientation before re-encoding without private camera/location metadata.
  image.rotate();
  if (format === "jpeg") return { ext: "jpg", data: await image.jpeg({ quality: 95 }).toBuffer() };
  if (format === "webp") return { ext: "webp", data: await image.webp({ quality: 95 }).toBuffer() };
  if (format === "svg") image.resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true });
  return { ext: "png", data: await image.png().toBuffer() };
}

export async function POST(request: NextRequest) {
  const authError = requireAuth(request);
  if (authError) return authError;

  const contentType = request.headers.get("content-type") ?? "";
  if (!/^multipart\/form-data\s*;/i.test(contentType)) {
    return NextResponse.json({ error: "Expected multipart form" }, { status: 415 });
  }

  let form: FormData;
  try {
    const bytes = await readBody(request, MAX_FILE_SIZE + FORM_OVERHEAD);
    if (bytes instanceof NextResponse) return bytes;
    form = await new Response(bytes, { headers: { "content-type": contentType } }).formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload body" }, { status: 400 });
  }

  const file = form.get("file");
  const type = form.get("type");
  if ((type !== "card" && type !== "logo") || !file || typeof file === "string" ||
      file.size === 0 || form.getAll("file").length !== 1 || form.getAll("type").length !== 1) {
    return NextResponse.json({ error: "Expected one image and one upload type" }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "File too large. Max 5MB." }, { status: 413 });
  }

  const image = await decode(file).catch(() => null);
  if (!image) {
    return NextResponse.json({ error: "Invalid or unsupported image" }, { status: 400 });
  }

  const filename = `upload-${randomUUID()}.${image.ext}`;
  const directory = join(process.cwd(), "public", "img", type);
  try {
    await mkdir(directory, { recursive: true });
    // Receiving and decoding the image may take longer than the session.
    const expired = requireAuth(request);
    if (expired) return expired;
    await writeFile(join(directory, filename), image.data, { flag: "wx" });
    return NextResponse.json({ url: `/img/${type}/${filename}`, filename });
  } catch {
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
