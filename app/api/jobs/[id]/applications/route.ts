import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Job, Application, User, JobSeekerProfile } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { withId } from "@/lib/serialize";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: jobId } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  await connectDB();
  const job = await Job.findById(jobId).select("employer_id").lean().catch(() => null);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  // Only the owning employer (or an admin) may see applicant details.
  if (job.employer_id !== session.userId && session.role !== "admin") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const apps = await Application.find({ job_id: jobId }).sort({ created_at: -1 }).lean();

  const seekerIds = [...new Set(apps.map((a) => a.seeker_id))];
  const users = await User.find({ _id: { $in: seekerIds } })
    .select("_id name email phone")
    .lean();
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const profiles = await JobSeekerProfile.find({ user_id: { $in: seekerIds } })
    .select("user_id skills experience photo_url")
    .lean();
  const profileMap = new Map(profiles.map((p) => [p.user_id, p]));

  const applications = apps.map((a) => {
    const u = userMap.get(a.seeker_id);
    const p = profileMap.get(a.seeker_id);
    return {
      ...withId(a),
      seeker_id: a.seeker_id,
      name: u?.name ?? null,
      email: u?.email ?? null,
      phone: u?.phone ?? null,
      skills: p?.skills ?? null,
      experience: p?.experience ?? null,
      photo_url: p?.photo_url ?? null,
    };
  });

  return NextResponse.json({ applications });
}
