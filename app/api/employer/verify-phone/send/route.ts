import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { EmployerProfile } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { generateOtp } from "@/lib/tokens";
import { sendSms } from "@/lib/sms";
import { rateLimit, rateLimitResponse, otpSendLimiter } from "@/lib/ratelimit";

const OTP_TTL_MS = 10 * 60 * 1000; // 10 min
const RESEND_COOLDOWN_MS = 60 * 1000;

// Accepts common Bangladeshi phone formats (01XXXXXXXXX, 8801XXXXXXXXX,
// +8801XXXXXXXXX) and normalizes to E.164 for the SMS provider.
function normalizeBdPhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "");
  if (/^\+8801\d{9}$/.test(digits)) return digits;
  if (/^8801\d{9}$/.test(digits)) return `+${digits}`;
  if (/^01\d{9}$/.test(digits)) return `+880${digits.slice(1)}`;
  return null;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "employer") {
    return NextResponse.json({ error: "Employer sign-in required" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const rawPhone = typeof body?.phone === "string" ? body.phone : "";
  const phone = normalizeBdPhone(rawPhone);
  if (!phone) {
    return NextResponse.json(
      { error: "Enter a valid Bangladeshi phone number (e.g. 01XXXXXXXXX)" },
      { status: 400 }
    );
  }

  const rl = await rateLimit(otpSendLimiter, `otp-send:user:${session.userId}`);
  if (!rl.success) return rateLimitResponse(rl.reset);

  await connectDB();
  const profile = await EmployerProfile.findOne({ user_id: session.userId }).select(
    "+otp_last_sent_at verified"
  );
  if (!profile) {
    return NextResponse.json({ error: "Complete your employer profile first" }, { status: 400 });
  }
  if (profile.verified && profile.phone === phone) {
    return NextResponse.json({ error: "This number is already verified" }, { status: 400 });
  }
  if (
    profile.otp_last_sent_at &&
    Date.now() - profile.otp_last_sent_at.getTime() < RESEND_COOLDOWN_MS
  ) {
    return NextResponse.json(
      { error: "Please wait a moment before requesting another code" },
      { status: 429 }
    );
  }

  const { code, hash } = generateOtp();
  profile.phone = phone;
  profile.otp_hash = hash;
  profile.otp_expires = new Date(Date.now() + OTP_TTL_MS);
  profile.otp_attempts = 0;
  profile.otp_last_sent_at = new Date();
  // Changing the number under review means any previous verification no
  // longer applies to it.
  profile.verified = false;
  await profile.save();

  try {
    await sendSms(phone, `Your Near Me verification code is ${code}. It expires in 10 minutes.`);
  } catch (err) {
    console.error("Failed to send OTP SMS:", err);
    return NextResponse.json(
      { error: "Couldn't send the code right now. Try again shortly." },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, phone });
}
