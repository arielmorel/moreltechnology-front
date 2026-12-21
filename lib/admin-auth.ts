import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  createSession,
  decodeSession,
  encodeSession,
  isValidAccessCode,
  type AdminSession,
} from "@/lib/admin-session";

export type { AdminSession };
export { createSession };

export async function setSessionCookie(session: AdminSession): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, encodeSession(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_MS / 1000,
  });
}

export async function getSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  // Server Components can't modify cookies; an invalid/expired cookie is
  // simply treated as "not logged in" (the proxy redirects to the login).
  return decodeSession(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function isAuthenticated(): Promise<boolean> {
  return (await getSession()) !== null;
}

/**
 * For API route handlers: returns a 401 response when there is no valid admin
 * session, or null when the request may proceed.
 *
 *   const denied = await requireAdmin();
 *   if (denied) return denied;
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  if (await isAuthenticated()) return null;
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export function validateAccessCode(code: string): boolean {
  return isValidAccessCode(code);
}
