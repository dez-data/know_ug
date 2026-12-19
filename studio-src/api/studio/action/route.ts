import { NextRequest, NextResponse } from "next/server";
import { studioAccessEnabled, sameOriginPost } from "@/lib/studio/access";

export async function POST(request: NextRequest) {
  const host = request.headers.get("host");
  if (!studioAccessEnabled(host ?? undefined)) return new NextResponse(null, { status: 404 });
  if (!sameOriginPost(request.headers.get("origin"), host, request.method)) return new NextResponse(null, { status: 403 });
  const cookie = request.cookies.get("studio-session")?.value;
  const token = request.headers.get("x-studio-token");
  if (!cookie || !token || cookie !== token) return new NextResponse(null, { status: 403 });
  return NextResponse.json({ ok: true });
}
