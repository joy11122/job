import crypto from "crypto";

/**
 * Shared helper for any "emailed link with a secret token" flow (email
 * verification now, password reset later). We only ever store the SHA-256
 * hash of the token in the DB — never the token itself — so a DB read (or
 * backup leak) can't be turned into a working verification/reset link.
 * The raw token only ever exists in memory long enough to put it in the
 * URL we email out.
 */
export function generateToken(): { token: string; hash: string } {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * 6-digit numeric code for SMS OTP flows (phone verification) — short
 * enough to type from a text message, unlike the long hex tokens used for
 * emailed links. Same hash-only-storage principle applies.
 */
export function generateOtp(): { code: string; hash: string } {
  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
  return { code, hash: hashToken(code) };
}
