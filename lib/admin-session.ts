import crypto from "crypto";

// Pure session helpers (no next/headers) so they can be used by both server
// actions and proxy.ts.

export const SESSION_COOKIE_NAME = "admin_session";
export const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface AdminSession {
  token: string;
  createdAt: number;
  expiresAt: number;
}

function getSecret(): string | null {
  // ADMIN_SESSION_SECRET is preferred; falling back to the access code keeps
  // existing deployments working and invalidates sessions if the code changes.
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_ACCESS_CODE || null;
}

function sign(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSession(): AdminSession {
  const now = Date.now();
  return {
    token: crypto.randomBytes(32).toString("hex"),
    createdAt: now,
    expiresAt: now + SESSION_DURATION_MS,
  };
}

/** Serializes a session as `<base64url json>.<hmac>`. */
export function encodeSession(session: AdminSession): string {
  const secret = getSecret();
  if (!secret) throw new Error("ADMIN_ACCESS_CODE is not configured");
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

/** Returns the session only if the signature is valid and it has not expired. */
export function decodeSession(value: string | undefined | null): AdminSession | null {
  if (!value) return null;
  const secret = getSecret();
  if (!secret) return null;

  const [payload, signature, ...rest] = value.split(".");
  if (!payload || !signature || rest.length > 0) return null;

  const expected = Buffer.from(sign(payload, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
    return null;
  }

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString()) as AdminSession;
    if (typeof session.expiresAt !== "number" || Date.now() >= session.expiresAt) return null;
    return session;
  } catch {
    return null;
  }
}

/** Constant-time comparison of the submitted code against ADMIN_ACCESS_CODE. */
export function isValidAccessCode(code: string): boolean {
  const validCode = process.env.ADMIN_ACCESS_CODE;
  if (!validCode) return false;
  const a = crypto.createHash("sha256").update(code).digest();
  const b = crypto.createHash("sha256").update(validCode).digest();
  return crypto.timingSafeEqual(a, b);
}
