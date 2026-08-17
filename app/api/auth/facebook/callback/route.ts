import { NextRequest, NextResponse } from "next/server";
import {
  exchangeFacebookCode,
  findOrLinkOAuthUser,
  createOAuthPendingToken,
  signInAs,
} from "@/lib/oauth";
import {
  getOAuthStateCookie,
  clearOAuthStateCookie,
  setOAuthPendingCookie,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  const expectedState = await getOAuthStateCookie("facebook");
  await clearOAuthStateCookie("facebook");

  if (oauthError) {
    // e.g. the person clicked "Cancel" on Facebook's consent screen.
    return NextResponse.redirect(`${origin}/login`);
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
  }

  try {
    const profile = await exchangeFacebookCode(origin, code);
    const result = await findOrLinkOAuthUser(profile);

    if (!result.isNewUser) {
      if (result.disabled) {
        return NextResponse.redirect(`${origin}/login?error=account_disabled`);
      }
      await signInAs(result.userId, result.role as "seeker" | "employer" | "admin", result.name);
      return NextResponse.redirect(`${origin}/nearby`);
    }

    const pendingToken = await createOAuthPendingToken(profile);
    await setOAuthPendingCookie(pendingToken);
    return NextResponse.redirect(`${origin}/auth/complete-profile`);
  } catch (err) {
    console.error("Facebook OAuth callback failed:", err);
    return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
  }
}
