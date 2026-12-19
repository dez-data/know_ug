import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { studioAccessEnabled, sameOriginPost } from "@/lib/studio/access";

export async function POST(request: NextRequest) {
  const host = request.headers.get("host");
  if (!studioAccessEnabled(host ?? undefined)) return new NextResponse(null, { status: 404 });
  if (!sameOriginPost(request.headers.get("origin"), host, request.method)) return new NextResponse(null, { status: 403 });
  const token = randomBytes(24).toString("base64url");
  const response = NextResponse.json({ ok: true });
  response.cookies.set("studio-session", token, { httpOnly: true, sameSite: "strict", secure: false, path: "/studio" });
  response.headers.set("x-studio-token", token);
  return response;
}
