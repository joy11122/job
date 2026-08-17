import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const SESSION_COOKIE = "near_me_session";
const SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || "dev-only-insecure-secret-change-me"
);

export interface SessionPayload {
  userId: string;
  role: "seeker" | "employer" | "admin";
  name: string;
  [key: string]: unknown;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET);
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

// --- OAuth (Google / Facebook) support ---
//
// Two short-lived cookies are used during the OAuth flow:
//  - "state" cookie: a random value we send to the provider and check
//    against what it hands back, to prevent CSRF on the callback.
//  - "pending" cookie: holds the signed OAuth profile for a brand-new
//    user between the callback (where we learn who they are) and the
//    complete-profile step (where they pick seeker/employer), since we
//    don't create the User record until we know the role.

const OAUTH_STATE_COOKIE_PREFIX = "near_me_oauth_state_";
const OAUTH_PENDING_COOKIE = "near_me_oauth_pending";
const OAUTH_COOKIE_MAX_AGE = 60 * 10; // 10 minutes — plenty for a login redirect round trip.

export async function setOAuthStateCookie(provider: string, state: string) {
  const store = await cookies();
  store.set(`${OAUTH_STATE_COOKIE_PREFIX}${provider}`, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: OAUTH_COOKIE_MAX_AGE,
  });
}

export async function getOAuthStateCookie(provider: string): Promise<string | null> {
  const store = await cookies();
  return store.get(`${OAUTH_STATE_COOKIE_PREFIX}${provider}`)?.value ?? null;
}

export async function clearOAuthStateCookie(provider: string) {
  const store = await cookies();
  store.delete(`${OAUTH_STATE_COOKIE_PREFIX}${provider}`);
}

export async function setOAuthPendingCookie(token: string) {
  const store = await cookies();
  store.set(OAUTH_PENDING_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: OAUTH_COOKIE_MAX_AGE,
  });
}

export async function getOAuthPendingCookie(): Promise<string | null> {
  const store = await cookies();
  return store.get(OAUTH_PENDING_COOKIE)?.value ?? null;
}

export async function clearOAuthPendingCookie() {
  const store = await cookies();
  store.delete(OAUTH_PENDING_COOKIE);
}
