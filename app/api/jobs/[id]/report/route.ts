import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Job, Report } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { reportSchema } from "@/lib/validation";
import { rateLimit, rateLimitResponse, reportLimiter } from "@/lib/ratelimit";

// Once this many distinct users have reported a job, it's pulled out of
// public search/browse pending review (see lib/geo.ts and
// app/api/jobs/route.ts) — not deleted, since a low bar that hides the
// listing outright would be an easy way to take down a competitor.
const FLAG_THRESHOLD = 3;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: jobId } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid report" },
      { status: 400 }
    );
  }

  const rl = await rateLimit(reportLimiter, `report:user:${session.userId}`);
  if (!rl.success) return rateLimitResponse(rl.reset);

  await connectDB();
  const job = await Job.findById(jobId).select("employer_id").lean().catch(() => null);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  if (job.employer_id === session.userId) {
    return NextResponse.json({ error: "You can't report your own listing" }, { status: 400 });
  }

  try {
    await Report.create({
      job_id: jobId,
      reporter_id: session.userId,
      reason: parsed.data.reason,
      details: parsed.data.details || null,
    });
  } catch (err) {
    // Duplicate-key error from the unique {job_id, reporter_id} index —
    // they've already reported this listing.
    if ((err as { code?: number })?.code === 11000) {
      return NextResponse.json(
        { error: "You've already reported this listing" },
        { status: 400 }
      );
    }
    throw err;
  }

  const reportCount = await Report.countDocuments({ job_id: jobId });
  if (reportCount >= FLAG_THRESHOLD) {
    await Job.updateOne({ _id: jobId }, { $set: { report_count: reportCount, flagged: true } });
  } else {
    await Job.updateOne({ _id: jobId }, { $set: { report_count: reportCount } });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
