import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { verifyPassword, createSessionToken, setSessionCookie } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import {
  rateLimit,
  rateLimitResponse,
  getClientIp,
  loginIpLimiter,
  loginEmailLimiter,
} from "@/lib/ratelimit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    const { email, password } = parsed.data;

    // Two independent checks: per-IP catches one attacker trying many
    // accounts, per-email catches a distributed attack (many IPs) all
    // aimed at one victim's account. Checked before touching the DB so a
    // brute-force burst doesn't also hammer Mongo.
    const ip = getClientIp(req);
    const ipCheck = await rateLimit(loginIpLimiter, `login:ip:${ip}`);
    if (!ipCheck.success) return rateLimitResponse(ipCheck.reset);
    const emailCheck = await rateLimit(loginEmailLimiter, `login:email:${email.toLowerCase()}`);
    if (!emailCheck.success) return rateLimitResponse(emailCheck.reset);

    await connectDB();
    const user = await User.findOne({ email: email.toLowerCase() }).lean();

    // Same error for "no user", "wrong password", and "signed up via
    // Google/Facebook and has no password" so we don't leak which emails
    // are registered or how they signed up.
    if (!user || !user.password_hash || !(await verifyPassword(password, user.password_hash))) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (user.status === "disabled") {
      return NextResponse.json(
        { error: "This account has been disabled. Contact support." },
        { status: 403 }
      );
    }

    const id = String(user._id);
    const token = await createSessionToken({
      userId: id,
      role: user.role,
      name: user.name,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (err) {
    // Without this, an unexpected error (e.g. a DB connection failure)
    // crashes the route and Next.js returns an HTML error page instead of
    // JSON. The client always expects JSON here, so an HTML response makes
    // res.json() throw and the login button silently does nothing.
    console.error("POST /api/auth/login failed:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
