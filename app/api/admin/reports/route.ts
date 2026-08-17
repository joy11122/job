import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Report, Job } from "@/lib/models";
import { requireAdmin } from "@/lib/admin";

export async function GET(req: NextRequest) {
  const gate = await requireAdmin();
  if (gate instanceof NextResponse) return gate;

  const statusParam = req.nextUrl.searchParams.get("status");
  const status = ["open", "reviewed", "dismissed"].includes(statusParam ?? "")
    ? statusParam
    : "open";

  await connectDB();

  const reports = await Report.find({ status })
    .sort({ created_at: -1 })
    .limit(200)
    .lean();

  const jobIds = [...new Set(reports.map((r) => r.job_id))];
  const jobs = await Job.find({ _id: { $in: jobIds } })
    .select("_id title city status flagged report_count employer_id")
    .lean();
  const jobMap = new Map(jobs.map((j) => [String(j._id), j]));

  const rows = reports.map((r) => {
    const job = jobMap.get(r.job_id);
    return {
      id: String(r._id),
      job_id: r.job_id,
      job_title: job?.title ?? "(job deleted)",
      job_city: job?.city ?? null,
      job_status: job?.status ?? null,
      job_flagged: Boolean(job?.flagged),
      job_report_count: job?.report_count ?? 0,
      reason: r.reason,
      details: r.details ?? null,
      status: r.status,
      created_at: (r.created_at as unknown as Date)?.toISOString?.() ?? String(r.created_at),
    };
  });

  return NextResponse.json({ reports: rows });
}
