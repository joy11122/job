import { SignJWT, jwtVerify } from "jose";
import { connectDB } from "@/lib/db";
import { User, JobSeekerProfile, EmployerProfile } from "@/lib/models";
import { createSessionToken, setSessionCookie } from "@/lib/auth";

const secretValue = process.env.NEXTAUTH_SECRET;

if (!secretValue) {
  throw new Error("NEXTAUTH_SECRET is not configured");
}

const SECRET = new TextEncoder().encode(secretValue);

export type OAuthProvider = "google" | "facebook";

export interface OAuthProfile {
  provider: OAuthProvider;
  providerId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

function redirectUri(origin: string, provider: OAuthProvider) {
  return `${origin}/api/auth/${provider}/callback`;
}

export function isProviderConfigured(provider: OAuthProvider): boolean {
  if (provider === "google") {
    return Boolean(
      process.env.GOOGLE_CLIENT_ID &&
        process.env.GOOGLE_CLIENT_SECRET
    );
  }

  return Boolean(
    process.env.FACEBOOK_CLIENT_ID &&
      process.env.FACEBOOK_CLIENT_SECRET
  );
}

/* =========================================================
   GOOGLE
   ========================================================= */

export function getGoogleAuthUrl(
  origin: string,
  state: string
): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || "",
    redirect_uri: redirectUri(origin, "google"),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCode(
  origin: string,
  code: string
): Promise<OAuthProfile> {
  const tokenRes = await fetch(
    "https://oauth2.googleapis.com/token",
    {
      method: "POST",
      headers: {
        "Content-Type":
          "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID || "",
        client_secret:
          process.env.GOOGLE_CLIENT_SECRET || "",
        redirect_uri: redirectUri(origin, "google"),
        grant_type: "authorization_code",
      }),
    }
  );

  if (!tokenRes.ok) {
    throw new Error(
      `Google token exchange failed: ${await tokenRes.text()}`
    );
  }

  const tokenData: {
    access_token: string;
  } = await tokenRes.json();

  if (!tokenData.access_token) {
    throw new Error(
      "Google token exchange returned no access token"
    );
  }

  const profileRes = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    }
  );

  if (!profileRes.ok) {
    throw new Error(
      `Google profile fetch failed: ${await profileRes.text()}`
    );
  }

  const profile: {
    sub: string;
    email?: string;
    name?: string;
    picture?: string;
  } = await profileRes.json();

  console.log(
    "GOOGLE PROFILE RESPONSE:",
    JSON.stringify(profile, null, 2)
  );

  if (!profile.email) {
    throw new Error("GOOGLE_EMAIL_MISSING");
  }

  return {
    provider: "google",
    providerId: profile.sub,
    email: profile.email,
    name:
      profile.name ||
      profile.email.split("@")[0],
    avatarUrl: profile.picture ?? null,
  };
}

/* =========================================================
   FACEBOOK
   ========================================================= */

export function getFacebookAuthUrl(
  origin: string,
  state: string
): string {
  const params = new URLSearchParams({
    client_id: process.env.FACEBOOK_CLIENT_ID || "",
    redirect_uri: redirectUri(origin, "facebook"),
    response_type: "code",

    // Request the permissions needed by the application.
    scope: "email public_profile",

    state,
  });

  const url =
    `https://www.facebook.com/v21.0/dialog/oauth?` +
    params.toString();

  console.log("FACEBOOK AUTH URL:", url);

  return url;
}

export async function exchangeFacebookCode(
  origin: string,
  code: string
): Promise<OAuthProfile> {
  /*
   * Step 1:
   * Exchange Facebook authorization code for an access token.
   */

  const tokenParams = new URLSearchParams({
    client_id: process.env.FACEBOOK_CLIENT_ID || "",
    client_secret:
      process.env.FACEBOOK_CLIENT_SECRET || "",
    redirect_uri: redirectUri(origin, "facebook"),
    code,
  });

  const tokenUrl =
    `https://graph.facebook.com/v21.0/oauth/access_token?` +
    tokenParams.toString();

  const tokenRes = await fetch(tokenUrl, {
    cache: "no-store",
  });

  if (!tokenRes.ok) {
    const errorText = await tokenRes.text();

    console.error(
      "FACEBOOK TOKEN EXCHANGE FAILED:",
      errorText
    );

    throw new Error(
      `Facebook token exchange failed: ${errorText}`
    );
  }

  const tokenData: {
    access_token?: string;
    token_type?: string;
  } = await tokenRes.json();

  if (!tokenData.access_token) {
    console.error(
      "FACEBOOK TOKEN RESPONSE:",
      JSON.stringify(tokenData, null, 2)
    );

    throw new Error(
      "Facebook token exchange returned no access token"
    );
  }

  /*
   * Step 2:
   * Fetch the Facebook user's profile.
   *
   * Explicitly request:
   * - id
   * - name
   * - email
   * - picture
   */

  const profileParams = new URLSearchParams({
    fields: "id,name,email,picture",
    access_token: tokenData.access_token,
  });

  const profileUrl =
    `https://graph.facebook.com/v21.0/me?` +
    profileParams.toString();

  const profileRes = await fetch(profileUrl, {
    cache: "no-store",
  });

  if (!profileRes.ok) {
    const errorText = await profileRes.text();

    console.error(
      "FACEBOOK PROFILE FETCH FAILED:",
      errorText
    );

    throw new Error(
      `Facebook profile fetch failed: ${errorText}`
    );
  }

  const profile: {
    id: string;
    name?: string;
    email?: string;
    picture?: {
      data?: {
        url?: string;
      };
    };
    error?: {
      message?: string;
      type?: string;
      code?: number;
    };
  } = await profileRes.json();

  /*
   * IMPORTANT:
   * This log will tell us exactly what Facebook returned.
   */
  console.log(
    "FACEBOOK PROFILE RESPONSE:",
    JSON.stringify(profile, null, 2)
  );

  if (profile.error) {
    console.error(
      "FACEBOOK PROFILE ERROR:",
      JSON.stringify(profile.error, null, 2)
    );

    throw new Error(
      `Facebook profile error: ${
        profile.error.message || "Unknown Facebook error"
      }`
    );
  }

  if (!profile.id) {
    throw new Error(
      "Facebook profile did not contain a user ID"
    );
  }

  /*
   * Facebook successfully authenticated the user,
   * but did not return an email.
   */
  if (!profile.email) {
    console.error(
      "FACEBOOK EMAIL MISSING. Full profile:",
      JSON.stringify(profile, null, 2)
    );

    throw new Error("FACEBOOK_EMAIL_MISSING");
  }

  return {
    provider: "facebook",
    providerId: profile.id,
    email: profile.email,
    name:
      profile.name ||
      profile.email.split("@")[0],
    avatarUrl:
      profile.picture?.data?.url ?? null,
  };
}

/* =========================================================
   GENERIC OAUTH
   ========================================================= */

export async function exchangeCodeForProfile(
  provider: OAuthProvider,
  origin: string,
  code: string
): Promise<OAuthProfile> {
  if (provider === "google") {
    return exchangeGoogleCode(origin, code);
  }

  return exchangeFacebookCode(origin, code);
}

/* =========================================================
   PENDING OAUTH TOKEN
   ========================================================= */

/**
 * Signs the OAuth profile so it can round-trip
 * through the pending cookie.
 */
export async function createOAuthPendingToken(
  profile: OAuthProfile
): Promise<string> {
  return new SignJWT({
    ...profile,
  })
    .setProtectedHeader({
      alg: "HS256",
    })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(SECRET);
}

export async function verifyOAuthPendingToken(
  token: string
): Promise<OAuthProfile | null> {
  try {
    const { payload } = await jwtVerify(
      token,
      SECRET
    );

    return payload as unknown as OAuthProfile;
  } catch {
    return null;
  }
}

/* =========================================================
   USER LOOKUP / LINKING
   ========================================================= */

const providerIdField = (
  provider: OAuthProvider
) =>
  provider === "google"
    ? "google_id"
    : "facebook_id";

/**
 * Called from both provider callbacks once we have
 * a verified profile.
 *
 * Existing account:
 * - Match provider ID first
 * - Match email second
 * - Link provider if necessary
 *
 * New account:
 * - Return isNewUser=true
 * - Caller sends user to complete-profile
 */
export async function findOrLinkOAuthUser(
  profile: OAuthProfile
): Promise<
  | { isNewUser: true }
  | {
      isNewUser: false;
      disabled: boolean;
      userId: string;
      role: string;
      name: string;
    }
> {
  await connectDB();

  const idField = providerIdField(
    profile.provider
  );

  const normalizedEmail =
    profile.email.toLowerCase().trim();

  const existing = await User.findOne({
    $or: [
      {
        [idField]: profile.providerId,
      },
      {
        email: normalizedEmail,
      },
    ],
  });

  if (!existing) {
    return {
      isNewUser: true,
    };
  }

  if (existing.status === "disabled") {
    return {
      isNewUser: false,
      disabled: true,
      userId: String(existing._id),
      role: existing.role,
      name: existing.name,
    };
  }

  let changed = false;

  /*
   * Link OAuth provider to existing account.
   */
  if (!existing[idField]) {
    existing[idField] = profile.providerId;
    changed = true;
  }

  /*
   * Add avatar if the existing account doesn't have one.
   */
  if (
    !existing.avatar_url &&
    profile.avatarUrl
  ) {
    existing.avatar_url =
      profile.avatarUrl;
    changed = true;
  }

  /*
   * OAuth provider has authenticated the email.
   */
  if (!existing.email_verified) {
    existing.email_verified = true;
    changed = true;
  }

  if (changed) {
    await existing.save();
  }

  return {
    isNewUser: false,
    disabled: false,
    userId: String(existing._id),
    role: existing.role,
    name: existing.name,
  };
}

/* =========================================================
   CREATE NEW USER
   ========================================================= */

/**
 * Creates a brand-new User + profile from a completed
 * OAuth signup and signs them in.
 */
export async function createUserFromOAuthProfile(
  profile: OAuthProfile,
  role: "seeker" | "employer"
): Promise<{
  userId: string;
  name: string;
}> {
  await connectDB();

  const idField = providerIdField(
    profile.provider
  );

  const normalizedEmail =
    profile.email.toLowerCase().trim();

  /*
   * Re-check for a race condition.
   */
  const existing = await User.findOne({
    $or: [
      {
        [idField]: profile.providerId,
      },
      {
        email: normalizedEmail,
      },
    ],
  });

  if (existing) {
    if (!existing[idField]) {
      existing[idField] =
        profile.providerId;

      await existing.save();
    }

    return {
      userId: String(existing._id),
      name: existing.name,
    };
  }

  const user = await User.create({
    name: profile.name,
    email: normalizedEmail,
    avatar_url: profile.avatarUrl,
    role,
    email_verified: true,
    [idField]: profile.providerId,
  });

  const userId = String(user._id);

  if (role === "seeker") {
    await JobSeekerProfile.create({
      user_id: userId,
    });
  } else {
    await EmployerProfile.create({
      user_id: userId,
      business_name: profile.name,
    });
  }

  return {
    userId,
    name: profile.name,
  };
}

/* =========================================================
   SESSION
   ========================================================= */

export async function signInAs(
  userId: string,
  role: "seeker" | "employer" | "admin",
  name: string
) {
  const token = await createSessionToken({
    userId,
    role,
    name,
  });

  await setSessionCookie(token);
}
