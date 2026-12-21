"use server";

import { headers } from "next/headers";
import {
  createSession,
  setSessionCookie,
  deleteSession,
  validateAccessCode,
  isAuthenticated,
} from "@/lib/admin-auth";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";

interface AuthResult {
  success: boolean;
  message: string;
}

export async function adminLogin(code: string): Promise<AuthResult> {
  // Per-client key so one person's failed attempts don't lock everyone out.
  const requestHeaders = await headers();
  const ip =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    "unknown";
  const rateLimitKey = `admin-login:${ip}`;
  const rateLimit = checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000);

  if (!rateLimit.success) {
    const minutes = Math.ceil(rateLimit.resetIn / 60_000);
    return {
      success: false,
      message: `Demasiados intentos. Intenta de nuevo en ${minutes} minuto${minutes > 1 ? "s" : ""}.`,
    };
  }

  if (!code || typeof code !== "string") {
    return { success: false, message: "Introduce el código de acceso." };
  }

  if (!validateAccessCode(code)) {
    const left = rateLimit.remaining;
    return {
      success: false,
      message:
        left > 0
          ? `Código incorrecto. Te quedan ${left} intento${left > 1 ? "s" : ""}.`
          : "Código incorrecto. Último intento agotado, espera 15 minutos.",
    };
  }

  const session = createSession();
  await setSessionCookie(session);
  resetRateLimit(rateLimitKey);

  return { success: true, message: "Acceso concedido." };
}

export async function adminLogout(): Promise<void> {
  await deleteSession();
}

export async function checkAdminSession(): Promise<boolean> {
  return isAuthenticated();
}
