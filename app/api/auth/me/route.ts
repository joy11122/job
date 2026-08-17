import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  // email_verified isn't in the JWT (it can change without the session
  // being re-issued, e.g. right after clicking the verify link), so it's
  // looked up fresh here instead of trusting a stale claim baked into the
  // 7-day session cookie.
  await connectDB();
  const dbUser = await User.findById(session.userId).select("email_verified").lean();

  return NextResponse.json({
    user: { ...session, emailVerified: dbUser?.email_verified ?? true },
  });
}
