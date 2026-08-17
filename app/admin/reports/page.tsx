import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Report, Job } from "@/lib/models";
import AdminJobActions from "@/components/AdminJobActions";

interface JobGroup {
  jobId: string;
  title: string;
  city: string | null;
  status: string;
  flagged: boolean;
  reportCount: number;
  reasons: { reason: string; details: string | null; created_at: string }[];
}

export default async function AdminReportsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/");

  await connectDB();

  const openReports = await Report.find({ status: "open" })
    .sort({ created_at: -1 })
    .limit(500)
    .lean();

  const jobIds = [...new Set(openReports.map((r) => r.job_id))];
  const jobs = await Job.find({ _id: { $in: jobIds } })
    .select("_id title city status flagged report_count")
    .lean();
  const jobMap = new Map(jobs.map((j) => [String(j._id), j]));

  const groups = new Map<string, JobGroup>();
  for (const r of openReports) {
    const job = jobMap.get(r.job_id);
    if (!groups.has(r.job_id)) {
      groups.set(r.job_id, {
        jobId: r.job_id,
        title: job?.title ?? "(listing deleted)",
        city: job?.city ?? null,
        status: job?.status ?? "unknown",
        flagged: Boolean(job?.flagged),
        reportCount: job?.report_count ?? 0,
        reasons: [],
      });
    }
    groups.get(r.job_id)!.reasons.push({
      reason: r.reason,
      details: r.details ?? null,
      created_at: (r.created_at as unknown as Date)?.toISOString?.() ?? String(r.created_at),
    });
  }

  const rows = [...groups.values()].sort((a, b) => b.reasons.length - a.reasons.length);

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Moderation queue</h1>
        <p className="text-sm text-neutral-600 mt-1">
          {rows.length === 0
            ? "No open reports right now."
            : `${rows.length} listing${rows.length === 1 ? "" : "s"} with open reports.`}
        </p>
      </div>

      {rows.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center text-sm text-neutral-500"
          style={{ borderColor: "var(--line)" }}
        >
          Nothing to review.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((g) => (
            <div
              key={g.jobId}
              className="rounded-2xl border p-5"
              style={{ borderColor: "var(--line)" }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/jobs/${g.jobId}`}
                    className="font-medium hover:underline"
                    target="_blank"
                  >
                    {g.title}
                  </Link>
                  <div className="text-xs text-neutral-500 mt-0.5">
                    {g.city ? `${g.city} · ` : ""}
                    status: {g.status}
                    {g.flagged ? " · flagged" : ""}
                  </div>
                </div>
                <AdminJobActions jobId={g.jobId} />
              </div>

              <ul className="mt-3 flex flex-col gap-1.5">
                {g.reasons.map((r, i) => (
                  <li key={i} className="text-sm text-neutral-700">
                    <span className="font-medium capitalize">{r.reason}</span>
                    {r.details && <span className="text-neutral-500"> — {r.details}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
