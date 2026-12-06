import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_ROOT_DOMAIN, parseHost } from "@/lib/host";

const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || DEFAULT_ROOT_DOMAIN;
const appHost = process.env.NEXT_PUBLIC_APP_HOST || rootDomain;

// Rewriting to a path that does not exist renders the not-found page with a 404.
function notFound(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/_not-found";
  return NextResponse.rewrite(url, { status: 404 });
}

export function middleware(request: NextRequest) {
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
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = `/w/${host.slug}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico).*)"],
};
