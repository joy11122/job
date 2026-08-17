import { NextRequest, NextResponse } from "next/server";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// One shared Redis client (Upstash's REST-based client is stateless/HTTP,
// so this is safe to reuse across serverless invocations the same way
// lib/db.ts reuses its Mongoose connection).
const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

let warned = false;
function warnNotConfigured() {
  if (warned) return;
  warned = true;
  console.warn(
    "[ratelimit] UPSTASH_REDIS_REST_URL/TOKEN not set — auth endpoints are " +
      "running WITHOUT rate limiting. Fine for local dev, not for production. " +
      "Get free credentials at https://upstash.com."
  );
}

function makeLimiter(requests: number, window: `${number} ${"s" | "m" | "h" | "d"}`) {
  if (!redis) return null;
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(requests, window),
    analytics: true,
    prefix: "near-me/ratelimit",
  });
}

// --- Limiters, one per attack surface ---
// Login gets two independent checks: per-IP (catches one attacker trying
// many accounts) and per-email (catches a distributed/botnet attack all
// aimed at one victim account, which a per-IP limit alone can't see).
export const loginIpLimiter = makeLimiter(10, "5 m");
export const loginEmailLimiter = makeLimiter(8, "15 m");
export const registerLimiter = makeLimiter(5, "1 h");
export const forgotPasswordIpLimiter = makeLimiter(10, "1 h");
export const forgotPasswordEmailLimiter = makeLimiter(3, "1 h");
export const resendVerifyLimiter = makeLimiter(5, "1 h");
// Apply is authenticated already, so this is abuse/spam protection
// (a scripted account blasting every job on the board) rather than
// brute-force protection.
export const applyLimiter = makeLimiter(30, "1 h");
// Phone-OTP: sending is capped low since each send costs real SMS money
// and could be used to spam a stranger's phone; confirming is capped a
// bit higher than the 5-attempt DB lockout below purely as a second layer.
export const otpSendLimiter = makeLimiter(5, "1 h");
export const otpConfirmLimiter = makeLimiter(15, "1 h");
// Loose enough for someone flagging several genuinely bad listings in one
// sitting, tight enough to stop scripted mass-reporting of a competitor.
export const reportLimiter = makeLimiter(20, "1 d");
export const uploadLimiter = makeLimiter(15, "1 h");

/**
 * Runs a limiter check. If Upstash isn't configured, fails OPEN (allows
 * the request) rather than breaking auth entirely in environments that
 * haven't set it up yet — but logs a loud one-time warning so it's not
 * silently unprotected in production.
 */
export async function rateLimit(
  limiter: Ratelimit | null,
  key: string
): Promise<{ success: boolean; reset?: number }> {
  if (!limiter) {
    warnNotConfigured();
    return { success: true };
  }
  const result = await limiter.limit(key);
  return { success: result.success, reset: result.reset };
}

export function getClientIp(req: NextRequest): string {
  // Vercel (and most proxies) set x-forwarded-for as "client, proxy1, proxy2…";
  // the first entry is the original client.
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const real = req.headers.get("x-real-ip");
  if (real) return real;
  return "unknown";
}

export function rateLimitResponse(reset?: number): NextResponse {
  const retryAfterSec = reset ? Math.max(1, Math.ceil((reset - Date.now()) / 1000)) : 60;
  return NextResponse.json(
    { error: "Too many requests. Please wait a bit and try again." },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
  );
}
