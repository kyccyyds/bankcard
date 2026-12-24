import { NextRequest, NextResponse } from "next/server";
import { auth } from "./auth";
import { z } from "zod";

export function requestToken(request: NextRequest) {
  const header = request.headers.get("authorization");
  const bearer = header?.startsWith("Bearer ") ? header.slice(7) : "";
  return bearer || request.cookies.get("session_token")?.value;
}

export function requireAuth(request: NextRequest): NextResponse | null {
  if (request.signal.aborted) {
    return NextResponse.json({ error: "Request cancelled" }, { status: 400 });
  }
  const token = requestToken(request);
  if (!token || !auth.verify(token)) {
    return NextResponse.json(
      { error: "Unauthorized. Please login first." },
      { status: 401 }
    );
  }

  return null; // null means auth passed
}

// Check the actual stream as well as Content-Length before parsing JSON or multipart.
export async function readBody(request: NextRequest, maxBytes: number) {
  const tooLarge = () => NextResponse.json({ error: "Request too large" }, { status: 413 });
  if (Number(request.headers.get("content-length")) > maxBytes) return tooLarge();
  const reader = request.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        void reader.cancel().catch(() => {});
        return tooLarge();
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks, size);
  } finally {
    reader.releaseLock();
  }
}

export async function parseBody(request: NextRequest): Promise<{ data: Record<string, unknown> | null; error: NextResponse | null }> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return { data: null, error: NextResponse.json({ error: "Expected JSON" }, { status: 415 }) };
  }
  try {
    const bytes = await readBody(request, 256 * 1024);
    if (bytes instanceof NextResponse) return { data: null, error: bytes };
    if (request.signal.aborted) throw new Error("Request cancelled");
    const data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    return { data, error: null };
  } catch {
    return { data: null, error: NextResponse.json({ error: "Invalid request body" }, { status: 400 }) };
  }
}

// Parse and validate JSON body with Zod schema
export async function parseBodyWithSchema<T extends z.ZodType>(
  request: NextRequest,
  schema: T
): Promise<
  | { data: z.infer<T>; error: null }
  | { data: null; error: NextResponse }
> {
  const { data: raw, error: parseError } = await parseBody(request);
  if (parseError) return { data: null, error: parseError };

  const result = schema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues.map((i) => ({
      path: i.path.join("."),
      message: i.message,
    }));
    return {
      data: null,
      error: NextResponse.json({ error: "Validation failed", issues }, { status: 400 }),
    };
  }

  return { data: result.data, error: null };
}

// A slow request body can outlive the session that started it.
export async function parseAuthenticatedBody<T extends z.ZodType>(request: NextRequest, schema: T) {
  const initialError = requireAuth(request);
  if (initialError) return { data: null, error: initialError };
  const result = await parseBodyWithSchema(request, schema);
  if (result.error) return result;
  const expired = requireAuth(request);
  return expired ? { data: null, error: expired } : result;
}

// Parse query params with Zod schema
export function parseSearchParams<T extends z.ZodType>(
  request: NextRequest,
  schema: T
): | { data: z.infer<T>; error: null }
  | { data: null; error: NextResponse } {
  const params: Record<string, string> = {};
  request.nextUrl.searchParams.forEach((value, key) => {
    params[key] = value;
  });

  const result = schema.safeParse(params);
  if (!result.success) {
    const issues = result.error.issues.map((i) => ({
      path: i.path.join("."),
      message: i.message,
    }));
    return {
      data: null,
      error: NextResponse.json({ error: "Invalid query parameters", issues }, { status: 400 }),
    };
  }

  return { data: result.data, error: null };
}
