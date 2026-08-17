import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User, JobSeekerProfile, EmployerProfile } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { withId } from "@/lib/serialize";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  await connectDB();

  const user = await User.findById(session.userId).select("_id name email phone role").lean();

  const profile =
    session.role === "seeker"
      ? await JobSeekerProfile.findOne({ user_id: session.userId }).lean()
      : await EmployerProfile.findOne({ user_id: session.userId }).lean();

  return NextResponse.json({
    user: user ? withId(user) : null,
    profile: profile ? withId(profile) : null,
  });
}

const SEEKER_FIELDS = [
  "bio",
  "skills",
  "experience",
  "education",
  "expected_salary",
  "preferred_categories",
  "availability",
  "cv_url",
  "photo_url",
];
const EMPLOYER_FIELDS = [
  "business_name",
  "description",
  "industry",
  "website",
  "logo_url",
];

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));

  const allowed = session.role === "seeker" ? SEEKER_FIELDS : EMPLOYER_FIELDS;
  const fields = Object.keys(body).filter((k) => allowed.includes(k));
  if (fields.length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  await connectDB();
  const update: Record<string, unknown> = {};
  for (const f of fields) update[f] = body[f];

  const profile =
    session.role === "seeker"
      ? await JobSeekerProfile.findOneAndUpdate(
          { user_id: session.userId },
          { $set: update },
          { new: true }
        ).lean()
      : await EmployerProfile.findOneAndUpdate(
          { user_id: session.userId },
          { $set: update },
          { new: true }
        ).lean();

  return NextResponse.json({ profile: profile ? withId(profile) : null });
}
