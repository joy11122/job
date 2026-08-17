import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getFacebookAuthUrl, isProviderConfigured } from "@/lib/oauth";
import { setOAuthStateCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const origin = new URL(req.url).origin;

  if (!isProviderConfigured("facebook")) {
    return NextResponse.redirect(`${origin}/login?error=facebook_not_configured`);
  }

  const state = crypto.randomUUID();
  await setOAuthStateCookie("facebook", state);

  return NextResponse.redirect(getFacebookAuthUrl(origin, state));
}
