import { NextRequest, NextResponse } from "next/server";
import { writeFileSync, renameSync, rmSync } from "fs";
import { randomUUID } from "node:crypto";
import { parseAuthenticatedBody, requestToken } from "@/lib/api-auth";
import { auth } from "@/lib/auth";
import { getSiteSettings, SETTINGS_FILE } from "@/lib/site-settings";
import { siteSettingsUpdateSchema } from "@/lib/schemas";

function unavailable() {
  return NextResponse.json({ error: "Site settings unavailable" }, {
    status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "5" },
  });
}

export async function GET() {
  try {
    const { allowedOrigins } = getSiteSettings();
    return NextResponse.json({ allowedOrigins }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return unavailable();
  }
}

// PATCH /api/site-settings
export async function PATCH(request: NextRequest) {
  try {
    const { data: body, error } = await parseAuthenticatedBody(request, siteSettingsUpdateSchema);
    if (error) return error;
    const { allowedOrigins, previousOrigins } = body;
    if (!previousOrigins) {
      return NextResponse.json({ error: "Read the current allowedOrigins and include them as previousOrigins" }, {
        status: 428, headers: { "Cache-Control": "no-store" },
      });
    }

    // Keep read, compare and atomic replacement inside the same cross-process
    // lock. Read the body before acquiring it so a slow client cannot hold it.
    const result = auth.withVerifiedSession(requestToken(request)!, () => {
      if (request.signal.aborted) return NextResponse.json({ error: "Request cancelled" }, { status: 400 });
      const current = getSiteSettings();
      if (JSON.stringify(previousOrigins) !== JSON.stringify(current.allowedOrigins)) {
        return NextResponse.json({ allowedOrigins: current.allowedOrigins }, { status: 409 });
      }
      const temporary = `${SETTINGS_FILE}.${randomUUID()}.tmp`;
      try {
        const json = JSON.stringify({ ...current, allowedOrigins }, null, 2);
        writeFileSync(temporary, json, { flag: "wx", mode: 0o600 });
        renameSync(temporary, /* turbopackIgnore: true */ SETTINGS_FILE);
      } finally {
        rmSync(temporary, { force: true });
      }
      return NextResponse.json({ allowedOrigins });
    });
    return result ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  } catch {
    return unavailable();
  }
}
