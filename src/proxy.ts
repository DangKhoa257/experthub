import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfig, siteUrl } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";
import { languageCookie, languageHeader, pathHeader, splitLocale } from "@/lib/i18n";

export async function proxy(request: NextRequest) {
  const { language, pathname } = splitLocale(request.nextUrl.pathname);
  // Keep the provider's single allow-listed callback and use the signed-out visitor's preference.
  const callbackLanguage =
    pathname === "/auth/confirm" && request.cookies.get(languageCookie)?.value === "en"
      ? "en"
      : language;
  const incoming = new Headers(request.headers);
  incoming.set(languageHeader, callbackLanguage);
  incoming.set(pathHeader, pathname);
  const routeResponse = () => {
    // Reuse the existing routes and preserve the outer browser URL for navigation and metadata.
    if (language === "en") {
      const url = request.nextUrl.clone();
      url.pathname = pathname;
      return NextResponse.rewrite(url, { request: { headers: incoming } });
    }
    return NextResponse.next({ request: { headers: incoming } });
  };

  if (
    request.method === "GET" &&
    pathname === "/" &&
    language === "vi" &&
    !request.nextUrl.search &&
    request.headers.get("sec-fetch-mode") === "navigate" &&
    request.cookies.get(languageCookie)?.value === "en"
  ) {
    const response = NextResponse.redirect(new URL("/en", request.url));
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  const config = supabaseConfig();
  if (!config) return routeResponse();

  let response = routeResponse();
  const client = createServerClient<Database>(config.url, config.key, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: siteUrl().startsWith("https:") },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (values, headers) => {
        for (const { name, value } of values) request.cookies.set(name, value);
        incoming.set("cookie", request.cookies.toString());
        response = routeResponse();
        for (const { name, value, options } of values) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers ?? {}))
          response.headers.set(name, value);
      },
    },
  });
  await client.auth.getClaims();
  return response;
}

export const config = {
  matcher: [
    "/((?!api/|og/|robots\\.txt|sitemap\\.xml|_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
