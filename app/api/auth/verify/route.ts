import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { hashToken } from "@/lib/tokens";

// Visited directly from the link in the verification email (a GET, not an
// API call from the app), so the result is a redirect to a page rather
// than JSON.
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const redirectTo = (status: "success" | "invalid" | "expired" | "already") =>
    NextResponse.redirect(new URL(`/verify-email?status=${status}`, req.url));

  if (!token) return redirectTo("invalid");

  await connectDB();
  const hash = hashToken(token);
  const user = await User.findOne({ email_verify_token_hash: hash }).select(
    "+email_verify_token_hash +email_verify_token_expires"
  );

  if (!user) return redirectTo("invalid");
  if (user.email_verified) return redirectTo("already");
  if (
    !user.email_verify_token_expires ||
    user.email_verify_token_expires.getTime() < Date.now()
  ) {
    return redirectTo("expired");
  }

  user.email_verified = true;
  user.email_verify_token_hash = null;
  user.email_verify_token_expires = null;
  await user.save();

  return redirectTo("success");
}
