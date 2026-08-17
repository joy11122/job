import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { EmployerProfile } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { hashToken } from "@/lib/tokens";
import { rateLimit, rateLimitResponse, otpConfirmLimiter } from "@/lib/ratelimit";

const MAX_ATTEMPTS = 5;

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "employer") {
    return NextResponse.json({ error: "Employer sign-in required" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: "Enter the 6-digit code" }, { status: 400 });
  }

  const rl = await rateLimit(otpConfirmLimiter, `otp-confirm:user:${session.userId}`);
  if (!rl.success) return rateLimitResponse(rl.reset);

  await connectDB();
  const profile = await EmployerProfile.findOne({ user_id: session.userId }).select(
    "+otp_hash +otp_expires +otp_attempts"
  );
  if (!profile || !profile.otp_hash || !profile.otp_expires) {
    return NextResponse.json(
      { error: "No verification in progress. Request a new code." },
      { status: 400 }
    );
  }
  if (profile.otp_expires.getTime() < Date.now()) {
    return NextResponse.json(
      { error: "That code expired. Request a new one." },
      { status: 400 }
    );
  }
  if ((profile.otp_attempts ?? 0) >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: "Too many incorrect attempts. Request a new code." },
      { status: 429 }
    );
  }

  if (hashToken(code) !== profile.otp_hash) {
    profile.otp_attempts = (profile.otp_attempts ?? 0) + 1;
    await profile.save();
    const remaining = MAX_ATTEMPTS - profile.otp_attempts;
    return NextResponse.json(
      {
        error:
          remaining > 0
            ? `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} left.`
            : "Too many incorrect attempts. Request a new code.",
      },
      { status: 400 }
    );
  }

  profile.verified = true;
  profile.otp_hash = null;
  profile.otp_expires = null;
  profile.otp_attempts = 0;
  await profile.save();

  return NextResponse.json({ ok: true, verified: true });
}
