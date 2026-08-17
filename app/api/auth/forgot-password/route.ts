import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { forgotPasswordSchema } from "@/lib/validation";
import { generateToken } from "@/lib/tokens";
import { sendEmail, passwordResetEmailHtml } from "@/lib/email";
import {
  rateLimit,
  rateLimitResponse,
  getClientIp,
  forgotPasswordIpLimiter,
  forgotPasswordEmailLimiter,
} from "@/lib/ratelimit";

const RESET_TTL_MS = 60 * 60 * 1000; // 1h — shorter-lived than email-verify links since a leaked reset link is more dangerous
const RESEND_COOLDOWN_MS = 60 * 1000;

const GENERIC_MESSAGE =
  "If an account exists for that email, we've sent a link to reset the password.";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const ipCheck = await rateLimit(forgotPasswordIpLimiter, `forgot:ip:${ip}`);
  if (!ipCheck.success) return rateLimitResponse(ipCheck.reset);

  const body = await req.json().catch(() => null);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase();

  // Keyed on the target email too — without this, an attacker could stay
  // under the per-IP cap while still mail-bombing one victim's inbox by
  // spacing requests out, or rotate IPs to bypass the IP check entirely.
  const emailCheck = await rateLimit(forgotPasswordEmailLimiter, `forgot:email:${email}`);
  if (!emailCheck.success) return rateLimitResponse(emailCheck.reset);

  await connectDB();
  const user = await User.findOne({ email }).select(
    "+reset_last_sent_at name email password_hash"
  );

  // The response is identical whether the account exists, has no password
  // (Google/Facebook-only), or is on cooldown — anything else would let a
  // caller probe which emails are registered.
  if (
    user &&
    user.password_hash &&
    (!user.reset_last_sent_at ||
      Date.now() - user.reset_last_sent_at.getTime() >= RESEND_COOLDOWN_MS)
  ) {
    const { token, hash } = generateToken();
    user.reset_token_hash = hash;
    user.reset_token_expires = new Date(Date.now() + RESET_TTL_MS);
    user.reset_last_sent_at = new Date();
    await user.save();

    const resetUrl = `${req.nextUrl.origin}/reset-password?token=${token}`;
    try {
      await sendEmail({
        to: user.email,
        subject: "Reset your password — Near Me",
        html: passwordResetEmailHtml(user.name, resetUrl),
        text: `Reset your password: ${resetUrl}`,
      });
    } catch (err) {
      console.error("Failed to send password reset email:", err);
    }
  }

  return NextResponse.json({ message: GENERIC_MESSAGE });
}
