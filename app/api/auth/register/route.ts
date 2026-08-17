import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User, JobSeekerProfile, EmployerProfile } from "@/lib/models";
import { hashPassword, createSessionToken, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { generateToken } from "@/lib/tokens";
import { sendEmail, verificationEmailHtml } from "@/lib/email";
import { rateLimit, rateLimitResponse, getClientIp, registerLimiter } from "@/lib/ratelimit";

const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24h

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const check = await rateLimit(registerLimiter, `register:ip:${ip}`);
    if (!check.success) return rateLimitResponse(check.reset);

    const body = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const { name, email, phone, password, role } = parsed.data;

    await connectDB();

    const existing = await User.findOne({ email: email.toLowerCase() }).select("_id").lean();
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      phone: phone || null,
      password_hash: passwordHash,
      role,
    });
    const id = String(user._id);

    if (role === "seeker") {
      await JobSeekerProfile.create({ user_id: id });
    } else {
      await EmployerProfile.create({ user_id: id, business_name: name });
    }

    // Issue an email-verification token and send it. This never blocks or
    // fails registration itself — an email provider hiccup shouldn't lock
    // someone out of the account they just created, and login only *warns*
    // about an unverified email rather than blocking (see login route),
    // so there's always a way to resend from within the app.
    try {
      const { token: verifyToken, hash } = generateToken();
      await User.updateOne(
        { _id: user._id },
        {
          $set: {
            email_verify_token_hash: hash,
            email_verify_token_expires: new Date(Date.now() + EMAIL_VERIFY_TTL_MS),
            email_verify_last_sent_at: new Date(),
          },
        }
      );
      const verifyUrl = `${req.nextUrl.origin}/api/auth/verify?token=${verifyToken}`;
      await sendEmail({
        to: email.toLowerCase(),
        subject: "Verify your email — Near Me",
        html: verificationEmailHtml(name, verifyUrl),
        text: `Verify your email: ${verifyUrl}`,
      });
    } catch (emailErr) {
      console.error("Failed to send verification email:", emailErr);
    }

    const sessionToken = await createSessionToken({ userId: id, role, name });
    await setSessionCookie(sessionToken);

    return NextResponse.json(
      { id, name, email: email.toLowerCase(), role },
      { status: 201 }
    );
  } catch (err) {
    // Same reasoning as the login route: never let an unhandled error fall
    // through to an HTML error page — the client always expects JSON.
    console.error("POST /api/auth/register failed:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
