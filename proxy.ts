import { NextRequest, NextResponse } from "next/server";

const englishPrefix = /^\/en(?:\/|$)/;
const localizedPrefix = /^\/(?:lug|nyn|ach)(?:\/|$)/;
const staticFilePath = /(?:^|\/)[^/]+\.[^/]+(?:\/|$)/;

function addRouteLanguage(request: NextRequest, language: string) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-route-language", language);
  return requestHeaders;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    /^\/en\/studio(?:\/|$)/.test(pathname) ||
    /^\/(?:lug|nyn|ach)\/studio(?:\/|$)/.test(pathname)
  ) {
    return new NextResponse(null, { status: 404 });
  }

  if (
    pathname === "/_next" ||
    pathname.startsWith("/_next/") ||
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname === "/studio" ||
    pathname.startsWith("/studio/") ||
    pathname === "/dev" ||
    pathname.startsWith("/dev/") ||
    staticFilePath.test(pathname)
  ) {
    return NextResponse.next();
  }

  if (englishPrefix.test(pathname)) {
    if (request.headers.get("x-route-language") === "en") {
      return NextResponse.next({
        request: { headers: addRouteLanguage(request, "en") },
      });
    }

    const destination = request.nextUrl.clone();
    destination.pathname = pathname.replace(englishPrefix, "/") || "/";
    return NextResponse.redirect(destination, 308);
  }

  if (localizedPrefix.test(pathname)) {
    const language = pathname.split("/")[1];
    return NextResponse.next({
      request: { headers: addRouteLanguage(request, language) },
    });
  }

  const destination = request.nextUrl.clone();
  destination.pathname = `/en${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(destination, {
    request: { headers: addRouteLanguage(request, "en") },
  });
}

export const config = {
  matcher: ["/:path*"],
};
