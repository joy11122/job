import { SignJWT, jwtVerify } from "jose";
import { connectDB } from "@/lib/db";
import { User, JobSeekerProfile, EmployerProfile } from "@/lib/models";
import { createSessionToken, setSessionCookie } from "@/lib/auth";

const SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || "dev-only-insecure-secret-change-me"
);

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
    return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  }
  return Boolean(process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET);
}

export function getGoogleAuthUrl(origin: string, state: string): string {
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

export function getFacebookAuthUrl(origin: string, state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.FACEBOOK_CLIENT_ID || "",
    redirect_uri: redirectUri(origin, "facebook"),
    response_type: "code",
    scope: "email public_profile",
    state,
  });
  return `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`;
}

export async function exchangeGoogleCode(origin: string, code: string): Promise<OAuthProfile> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      redirect_uri: redirectUri(origin, "google"),
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`Google token exchange failed: ${await tokenRes.text()}`);
  }
  const tokenData: { access_token: string } = await tokenRes.json();

  const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!profileRes.ok) {
    throw new Error(`Google profile fetch failed: ${await profileRes.text()}`);
  }
  const profile: { sub: string; email?: string; name?: string; picture?: string } =
    await profileRes.json();

  if (!profile.email) {
    throw new Error("Google account has no public email");
  }

  return {
    provider: "google",
    providerId: profile.sub,
    email: profile.email,
    name: profile.name || profile.email.split("@")[0],
    avatarUrl: profile.picture ?? null,
  };
}

export async function exchangeFacebookCode(origin: string, code: string): Promise<OAuthProfile> {
  const tokenParams = new URLSearchParams({
    client_id: process.env.FACEBOOK_CLIENT_ID || "",
    client_secret: process.env.FACEBOOK_CLIENT_SECRET || "",
    redirect_uri: redirectUri(origin, "facebook"),
    code,
  });
  const tokenRes = await fetch(
    `https://graph.facebook.com/v21.0/oauth/access_token?${tokenParams.toString()}`
  );
  if (!tokenRes.ok) {
    throw new Error(`Facebook token exchange failed: ${await tokenRes.text()}`);
  }
  const tokenData: { access_token: string } = await tokenRes.json();

  const profileRes = await fetch(
    `https://graph.facebook.com/me?fields=id,name,email,picture&access_token=${tokenData.access_token}`
  );
  if (!profileRes.ok) {
    throw new Error(`Facebook profile fetch failed: ${await profileRes.text()}`);
  }
  const profile: {
    id: string;
    name?: string;
    email?: string;
    picture?: { data?: { url?: string } };
  } = await profileRes.json();

  if (!profile.email) {
    throw new Error(
      "Facebook account has no email on file (or didn't grant the email permission)"
    );
  }

  return {
    provider: "facebook",
    providerId: profile.id,
    email: profile.email,
    name: profile.name || profile.email.split("@")[0],
    avatarUrl: profile.picture?.data?.url ?? null,
  };
}

export async function exchangeCodeForProfile(
  provider: OAuthProvider,
  origin: string,
  code: string
): Promise<OAuthProfile> {
  return provider === "google"
    ? exchangeGoogleCode(origin, code)
    : exchangeFacebookCode(origin, code);
}

/** Signs the OAuth profile so it can round-trip through the pending cookie. */
export async function createOAuthPendingToken(profile: OAuthProfile): Promise<string> {
  return new SignJWT({ ...profile })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(SECRET);
}

export async function verifyOAuthPendingToken(token: string): Promise<OAuthProfile | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as OAuthProfile;
  } catch {
    return null;
  }
}

const providerIdField = (provider: OAuthProvider) =>
  provider === "google" ? "google_id" : "facebook_id";

/**
 * Called from both provider callbacks once we have a verified profile.
 * If an account already exists (matched by provider ID, then by email —
 * so someone who first registered with email/password can still link
 * Google/Facebook to the same account), logs them in immediately.
 * Otherwise returns `{ isNewUser: true }` so the caller can send them to
 * pick a role before the account is created.
 */
export async function findOrLinkOAuthUser(
  profile: OAuthProfile
): Promise<{ isNewUser: true } | { isNewUser: false; disabled: boolean; userId: string; role: string; name: string }> {
  await connectDB();
  const idField = providerIdField(profile.provider);

  const existing = await User.findOne({
    $or: [{ [idField]: profile.providerId }, { email: profile.email.toLowerCase() }],
  });

  if (!existing) {
    return { isNewUser: true };
  }

  if (existing.status === "disabled") {
    return { isNewUser: false, disabled: true, userId: String(existing._id), role: existing.role, name: existing.name };
  }

  let changed = false;
  if (!existing[idField]) {
    existing[idField] = profile.providerId;
    changed = true;
  }
  if (!existing.avatar_url && profile.avatarUrl) {
    existing.avatar_url = profile.avatarUrl;
    changed = true;
  }
  // Someone who registered with email/password and later links Google/
  // Facebook has, by definition, just proven they control that inbox —
  // count that as verification too, even if they never clicked the
  // original emailed link.
  if (!existing.email_verified) {
    existing.email_verified = true;
    changed = true;
  }
  if (changed) await existing.save();

  return {
    isNewUser: false,
    disabled: false,
    userId: String(existing._id),
    role: existing.role,
    name: existing.name,
  };
}

/** Creates a brand-new User + profile from a completed pending signup and signs them in. */
export async function createUserFromOAuthProfile(
  profile: OAuthProfile,
  role: "seeker" | "employer"
): Promise<{ userId: string; name: string }> {
  await connectDB();
  const idField = providerIdField(profile.provider);

  // Re-check for a race: someone could have finished registering (e.g. in
  // another tab) between the callback and this step.
  const existing = await User.findOne({
    $or: [{ [idField]: profile.providerId }, { email: profile.email.toLowerCase() }],
  });
  if (existing) {
    if (!existing[idField]) {
      existing[idField] = profile.providerId;
      await existing.save();
    }
    return { userId: String(existing._id), name: existing.name };
  }

  const user = await User.create({
    name: profile.name,
    email: profile.email.toLowerCase(),
    avatar_url: profile.avatarUrl,
    role,
    email_verified: true, // Google/Facebook already confirmed this address.
    [idField]: profile.providerId,
  });
  const userId = String(user._id);

  if (role === "seeker") {
    await JobSeekerProfile.create({ user_id: userId });
  } else {
    await EmployerProfile.create({ user_id: userId, business_name: profile.name });
  }

  return { userId, name: profile.name };
}

export async function signInAs(userId: string, role: "seeker" | "employer" | "admin", name: string) {
  const token = await createSessionToken({ userId, role, name });
  await setSessionCookie(token);
}
