import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { parseBodyWithSchema, requestToken } from "@/lib/api-auth";
import { getClientIp } from "@/lib/rate-limit";
import { authSchema } from "@/lib/schemas";

function setSessionCookie(res: NextResponse, token: string, duration: number) {
  res.cookies.set("session_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: duration * 60,
  });
}

function unauthorized() {
  return NextResponse.json({ error: "Invalid token" }, { status: 401 });
}

export async function POST(request: NextRequest) {
  const { data: body, error } = await parseBodyWithSchema(request, authSchema);
  if (error) return error;

  if (body.action === "login") {
    const duration = body.duration ?? 60;
    const result = auth.login(getClientIp(request.headers), body.password, duration);
    if ("unavailable" in result) {
      return NextResponse.json({ error: "Login unavailable" }, { status: 503 });
    }
    if ("token" in result) {
      const res = NextResponse.json({ ok: true });
      setSessionCookie(res, result.token, duration);
      return res;
    }
    if (result.retryAfter) {
      return NextResponse.json(
        { error: "Too many login attempts" },
        { status: 429, headers: { "Retry-After": String(result.retryAfter) } }
      );
    }
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  // Keep the original POST actions for existing clients.
  if (body.action === "logout") return DELETE(request);
  if (body.action === "refresh") return renew(request, body.duration);

  const token = requestToken(request);
  if (!token) return unauthorized();
  const result = auth.changePassword(token, body.currentPassword, body.newPassword);
  if (typeof result === "object") {
    return NextResponse.json({ error: "Too many password attempts" }, {
      status: 429, headers: { "Retry-After": String(result.retryAfter) },
    });
  }
  if (result === "unauthorized") return unauthorized();
  if (result === "invalid") {
    return NextResponse.json({ error: "Password change failed" }, { status: 400 });
  }
  const res = NextResponse.json({ ok: true, action: "change-password", message: "Password changed" });
  res.cookies.delete("session_token");
  return res;
}

function renew(request: NextRequest, minutes?: number) {
  const token = requestToken(request);
  if (!token) return unauthorized();
  const duration = auth.refresh(token, minutes);
  if (!duration) return unauthorized();
  const res = NextResponse.json({ message: "Token refreshed", duration });
  if (request.cookies.get("session_token")?.value === token) setSessionCookie(res, token, duration);
  return res;
}

export function PATCH(request: NextRequest) {
  return renew(request);
}

export function DELETE(request: NextRequest) {
  const token = requestToken(request);
  if (token) auth.logout(token);
  const res = NextResponse.json({ ok: true, action: "logout", message: "Logged out" });
  if (request.cookies.get("session_token")?.value === token) res.cookies.delete("session_token");
  return res;
}

export async function GET(request: NextRequest) {
  const token = requestToken(request);
  const valid = !!token && auth.verify(token);
  return NextResponse.json({ valid }, {
    status: valid ? 200 : 401,
    headers: { "Cache-Control": "no-store" },
  });
}
