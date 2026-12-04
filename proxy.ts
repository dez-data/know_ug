import { NextRequest, NextResponse } from "next/server";

const englishPrefix = /^\/en(?:\/|$)/;
const localizedPrefix = /^\/(?:lug|nyn|ach)(?:\/|$)/;
const staticFilePath = /(?:^|\/)[^/]+\.[^/]+(?:\/|$)/;

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname === "/_next" ||
    pathname.startsWith("/_next/") ||
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    staticFilePath.test(pathname)
  ) {
    return NextResponse.next();
  }

  if (englishPrefix.test(pathname)) {
    const destination = request.nextUrl.clone();
    destination.pathname = pathname.replace(englishPrefix, "/") || "/";
    return NextResponse.redirect(destination, 308);
  }

  if (localizedPrefix.test(pathname)) {
    return NextResponse.next();
  }

  const destination = request.nextUrl.clone();
  destination.pathname = `/en${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(destination);
}

export const config = {
  matcher: ["/:path*"],
};
