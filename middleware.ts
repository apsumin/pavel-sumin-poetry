import { NextRequest, NextResponse } from "next/server";

import { ADMIN_PATH } from "@/lib/constants";

/**
 * The admin panel physically lives at /admin but is ONLY reachable through
 * the secret URL /<ADMIN_PATH> (default /admin-x7k2, configurable via
 * ADMIN_SECRET_PATH in .env). Direct requests to /admin return 404.
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return new NextResponse(null, { status: 404 });
  }

  const secret = `/${ADMIN_PATH}`;
  if (pathname === secret || pathname.startsWith(`${secret}/`)) {
    const url = req.nextUrl.clone();
    url.pathname = `/admin${pathname.slice(secret.length)}` || "/admin";
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|demo-audio/|robots.txt|sitemap.xml|rss.xml).*)",
  ],
};
