import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { resetPasswordSchema } from "@/lib/validation";
import { hashToken } from "@/lib/tokens";
import { hashPassword, clearSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  await connectDB();
  const hash = hashToken(parsed.data.token);
  const user = await User.findOne({ reset_token_hash: hash }).select(
    "+reset_token_hash +reset_token_expires"
  );

  if (!user || !user.reset_token_expires || user.reset_token_expires.getTime() < Date.now()) {
    return NextResponse.json(
      { error: "This reset link is invalid or has expired. Request a new one." },
      { status: 400 }
    );
  }

  user.password_hash = await hashPassword(parsed.data.password);
  user.reset_token_hash = null;
  user.reset_token_expires = null;
  await user.save();

  // Sessions here are stateless JWTs, so we can't revoke every device the
  // account is logged in on — but we can at least sign out the browser
  // performing the reset, so the reset actually forces a fresh login with
  // the new password instead of silently keeping the old session alive.
  await clearSessionCookie();

  return NextResponse.json({ ok: true });
}
