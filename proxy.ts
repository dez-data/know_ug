import { NextRequest, NextResponse } from "next/server";

const languages = new Set(["en", "lug", "nyn", "ach"]);

export function proxy(request: NextRequest) {
  const queryLanguage = request.nextUrl.searchParams.get("lang");
  const cookieLanguage = request.cookies.get("lang")?.value;
  const validQueryLanguage =
    queryLanguage !== null && languages.has(queryLanguage);
  const validCookieLanguage =
    cookieLanguage !== undefined && languages.has(cookieLanguage);
  const language = validQueryLanguage
    ? queryLanguage
    : validCookieLanguage
      ? cookieLanguage
      : "en";

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-selected-language", language);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  if (languages.has(queryLanguage ?? "") && queryLanguage !== cookieLanguage) {
    response.cookies.set("lang", language, {
      path: "/",
      sameSite: "lax",
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
