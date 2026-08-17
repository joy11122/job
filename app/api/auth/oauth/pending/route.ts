import { NextResponse } from "next/server";
import { getOAuthPendingCookie } from "@/lib/auth";
import { verifyOAuthPendingToken } from "@/lib/oauth";

export async function GET() {
  const token = await getOAuthPendingCookie();
  if (!token) {
    return NextResponse.json({ profile: null }, { status: 200 });
  }
  const profile = await verifyOAuthPendingToken(token);
  if (!profile) {
    return NextResponse.json({ profile: null }, { status: 200 });
  }
  return NextResponse.json({
    profile: { name: profile.name, email: profile.email, avatarUrl: profile.avatarUrl },
  });
}
