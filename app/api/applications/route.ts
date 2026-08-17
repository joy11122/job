import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Application, Job, EmployerProfile } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { withId } from "@/lib/serialize";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  await connectDB();
  const apps = await Application.find({ seeker_id: session.userId })
    .sort({ created_at: -1 })
    .lean();

  const jobIds = [...new Set(apps.map((a) => a.job_id))];
  const jobs = await Job.find({ _id: { $in: jobIds } }).select("_id title employer_id").lean();
  const jobMap = new Map(jobs.map((j) => [String(j._id), j]));
  const employerIds = [...new Set(jobs.map((j) => j.employer_id))];
  const employers = await EmployerProfile.find({ user_id: { $in: employerIds } })
    .select("user_id business_name")
    .lean();
  const employerMap = new Map(employers.map((e) => [e.user_id, e]));

  const applications = apps.map((a) => {
    const job = jobMap.get(a.job_id);
    const employer = job ? employerMap.get(job.employer_id) : undefined;
    return {
      ...withId(a),
      job_id: a.job_id,
      title: job?.title ?? null,
      business_name: employer?.business_name ?? null,
    };
  });

  return NextResponse.json({ applications });
}
