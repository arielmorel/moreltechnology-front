import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, decodeSession } from "@/lib/admin-session";

const ADMIN_LOGIN_PATH = "/admin";

function isAdminRoute(pathname: string): boolean {
  return pathname.startsWith("/admin");
}

function isLoginPage(pathname: string): boolean {
  return pathname === ADMIN_LOGIN_PATH || pathname === ADMIN_LOGIN_PATH + "/";
}


export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  if (!isAdminRoute(pathname)) {
    return NextResponse.next();
  }

  const authenticated =
    decodeSession(request.cookies.get(SESSION_COOKIE_NAME)?.value) !== null;

  if (!authenticated && !isLoginPage(pathname)) {
    const loginUrl = new URL(ADMIN_LOGIN_PATH, request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (authenticated && isLoginPage(pathname)) {
    const dashboardUrl = new URL("/admin/dashboard", request.url);
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
