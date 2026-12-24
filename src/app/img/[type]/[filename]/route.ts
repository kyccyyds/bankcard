import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { uploadName } from "@/lib/upload-name";

// Next serves known public files first. In production the list is built on
// startup, so freshly uploaded images need a fallback until the next restart.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ type: string; filename: string }> }
) {
  const { type, filename } = await params;
  const match = uploadName.exec(filename);
  if ((type !== "logo" && type !== "card") || !match) return new Response(null, { status: 404 });

  try {
    const file = join(/* turbopackIgnore: true */ process.cwd(), "public", "img", type, filename);
    const bytes = await readFile(/* turbopackIgnore: true */ file);
    const mime = match[1] === "jpg" ? "jpeg" : match[1];
    return new Response(bytes, {
      headers: {
        "Content-Type": "image/" + mime,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-cache",
      },
    });
  } catch (error) {
    return new Response(null, { status: (error as NodeJS.ErrnoException).code === "ENOENT" ? 404 : 500 });
  }
}
