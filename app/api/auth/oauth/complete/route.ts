import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOAuthPendingCookie, clearOAuthPendingCookie } from "@/lib/auth";
import {
  verifyOAuthPendingToken,
  createUserFromOAuthProfile,
  signInAs,
} from "@/lib/oauth";

const bodySchema = z.object({
  role: z.enum(["seeker", "employer"]),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Choose an account type" }, { status: 400 });
    }

    const token = await getOAuthPendingCookie();
    const profile = token ? await verifyOAuthPendingToken(token) : null;
    if (!profile) {
      return NextResponse.json(
        { error: "Your sign-up session expired. Please try Google/Facebook login again." },
        { status: 400 }
      );
    }

    const { userId, name } = await createUserFromOAuthProfile(profile, parsed.data.role);
    await signInAs(userId, parsed.data.role, name);
    await clearOAuthPendingCookie();

    return NextResponse.json({ id: userId, name, role: parsed.data.role });
  } catch (err) {
    console.error("POST /api/auth/oauth/complete failed:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
