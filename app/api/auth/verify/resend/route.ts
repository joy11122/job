import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { generateToken } from "@/lib/tokens";
import { sendEmail, verificationEmailHtml } from "@/lib/email";
import { rateLimit, rateLimitResponse, resendVerifyLimiter } from "@/lib/ratelimit";

const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const RESEND_COOLDOWN_MS = 60 * 1000; // 1 min between resend requests

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const rl = await rateLimit(resendVerifyLimiter, `resend-verify:user:${session.userId}`);
  if (!rl.success) return rateLimitResponse(rl.reset);

  await connectDB();
  const user = await User.findById(session.userId).select(
    "+email_verify_last_sent_at name email email_verified"
  );
  if (!user) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }
  if (user.email_verified) {
    return NextResponse.json({ error: "Your email is already verified" }, { status: 400 });
  }
  if (
    user.email_verify_last_sent_at &&
    Date.now() - user.email_verify_last_sent_at.getTime() < RESEND_COOLDOWN_MS
  ) {
    return NextResponse.json(
      { error: "Please wait a moment before requesting another email" },
      { status: 429 }
    );
  }

  const { token, hash } = generateToken();
  user.email_verify_token_hash = hash;
  user.email_verify_token_expires = new Date(Date.now() + EMAIL_VERIFY_TTL_MS);
  user.email_verify_last_sent_at = new Date();
  await user.save();

  const verifyUrl = `${req.nextUrl.origin}/api/auth/verify?token=${token}`;
  try {
    await sendEmail({
      to: user.email,
      subject: "Verify your email — Near Me",
      html: verificationEmailHtml(user.name, verifyUrl),
      text: `Verify your email: ${verifyUrl}`,
    });
  } catch (err) {
    console.error("Failed to send verification email:", err);
    return NextResponse.json(
      { error: "Couldn't send the email right now. Try again shortly." },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true });
}
