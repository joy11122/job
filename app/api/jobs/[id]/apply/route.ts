import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Job, Application, JobSeekerProfile, Notification, User } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { applySchema } from "@/lib/validation";
import { withId } from "@/lib/serialize";
import { rateLimit, rateLimitResponse, applyLimiter } from "@/lib/ratelimit";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: jobId } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (session.role !== "seeker") {
    return NextResponse.json(
      { error: "Only job seeker accounts can apply to jobs" },
      { status: 403 }
    );
  }

  const rl = await rateLimit(applyLimiter, `apply:user:${session.userId}`);
  if (!rl.success) return rateLimitResponse(rl.reset);

  await connectDB();

  const applicant = await User.findById(session.userId).select("email_verified").lean();
  if (!applicant?.email_verified) {
    return NextResponse.json(
      { error: "Please verify your email address before applying to jobs" },
      { status: 403 }
    );
  }

  const job = await Job.findById(jobId).lean().catch(() => null);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  if (job.status === "closed" || job.status === "expired") {
    return NextResponse.json(
      { error: "This job is no longer accepting applications" },
      { status: 409 }
    );
  }
  if (
    job.application_deadline &&
    new Date(job.application_deadline).getTime() < Date.now()
  ) {
    await Job.updateOne({ _id: jobId }, { $set: { status: "expired" } });
    return NextResponse.json(
      { error: "The application deadline for this job has passed" },
      { status: 409 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = applySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid application data" }, { status: 400 });
  }

  // DB-level unique index on (job_id, seeker_id) is the real guarantee
  // against duplicates (handles race conditions); this check just gives a
  // clean error message in the common case.
  const existing = await Application.findOne({ job_id: jobId, seeker_id: session.userId })
    .select("_id")
    .lean();
  if (existing) {
    return NextResponse.json(
      { error: "You have already applied to this job" },
      { status: 409 }
    );
  }

  const seekerProfile = await JobSeekerProfile.findOne({ user_id: session.userId })
    .select("cv_url")
    .lean();

  let application;
  try {
    application = await Application.create({
      job_id: jobId,
      seeker_id: session.userId,
      cover_message: parsed.data.coverMessage ?? null,
      cv_url: seekerProfile?.cv_url ?? null,
    });
  } catch {
    return NextResponse.json(
      { error: "You have already applied to this job" },
      { status: 409 }
    );
  }

  await Notification.create({
    user_id: job.employer_id,
    type: "new_application",
    message: `New application for ${job.title}`,
  });

  return NextResponse.json({ application: withId(application.toObject()) }, { status: 201 });
}
