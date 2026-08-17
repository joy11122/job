import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getGoogleAuthUrl, isProviderConfigured } from "@/lib/oauth";
import { setOAuthStateCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const origin = new URL(req.url).origin;

  if (!isProviderConfigured("google")) {
    return NextResponse.redirect(`${origin}/login?error=google_not_configured`);
  }

  const state = crypto.randomUUID();
  await setOAuthStateCookie("google", state);

  return NextResponse.redirect(getGoogleAuthUrl(origin, state));
}
