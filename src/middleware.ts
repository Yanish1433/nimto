import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_ROOT_DOMAIN, parseHost } from "./lib/host";
import { refreshSession } from "./lib/supabase/middleware";

const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || DEFAULT_ROOT_DOMAIN;
const appHost = process.env.NEXT_PUBLIC_APP_HOST || rootDomain;

// Rewriting to a path that does not exist renders the not-found page with a 404.
function notFound(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/_not-found";
  return NextResponse.rewrite(url, { status: 404 });
}

export async function middleware(request: NextRequest) {
  const host = parseHost(
    request.headers.get("host") ?? "",
    rootDomain,
    process.env.NODE_ENV === "development",
    appHost,
  );
  const { pathname } = request.nextUrl;

  if (host.kind === "invalid") return notFound(request);

  if (host.kind === "app") {
    // /w/... is internal: wedding pages are only reachable through their subdomain.
    if (pathname === "/w" || pathname.startsWith("/w/")) return notFound(request);
    // Sign-in lives on the app host only. Guest pages below never touch Supabase Auth or its cookies.
    return refreshSession(request);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/w/${host.slug}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

// /p/ (photo files, src/app/p) is exempt: it must answer on every host, and an image needs no session refresh.
// So is /samples/ (public/samples: the stand-in pictures the built-in sample weddings show), and /og-cards/ (the
// share-card backgrounds and fonts). A wedding's share image itself, /og, has no slash and is rewritten as usual.
export const config = {
  matcher: ["/((?!_next/|p/|samples/|templates/|og-cards/|favicon.ico).*)"],
};
