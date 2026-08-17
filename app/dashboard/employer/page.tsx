import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Job, Application } from "@/lib/models";
import JobStatusActions from "@/components/JobStatusActions";
import DashboardNotifications from "@/components/DashboardNotifications";

interface JobRow {
  id: string;
  title: string;
  status: string;
  views: number;
  created_at: string;
  applicant_count: number;
  flagged: boolean;
}

export default async function EmployerDashboard() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "employer") redirect("/dashboard/seeker");

  await connectDB();

  const rawJobs = await Job.find({ employer_id: session.userId })
    .sort({ created_at: -1 })
    .select("_id title status views created_at flagged")
    .lean();
  const jobIds = rawJobs.map((j) => String(j._id));
  const applicantCounts = await Application.aggregate([
    { $match: { job_id: { $in: jobIds } } },
    { $group: { _id: "$job_id", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(applicantCounts.map((c) => [c._id as string, c.count as number]));

  // "Needs attention" = applications no one has moved past the default
  // "applied"/"viewed" status yet — the ones actually waiting on the
  // employer to do something, as opposed to ones already shortlisted,
  // rejected, etc.
  const pendingCounts = await Application.aggregate([
    { $match: { job_id: { $in: jobIds }, status: { $in: ["applied", "viewed"] } } },
    { $group: { _id: "$job_id", count: { $sum: 1 } } },
  ]);
  const pendingMap = new Map(pendingCounts.map((c) => [c._id as string, c.count as number]));

  const jobs: JobRow[] = rawJobs.map((j) => ({
    id: String(j._id),
    title: j.title,
    status: j.status,
    views: j.views,
    created_at:
      (j.created_at as unknown as Date)?.toISOString?.() ?? String(j.created_at),
    applicant_count: countMap.get(String(j._id)) ?? 0,
    flagged: Boolean(j.flagged),
  }));

  const needsAttention = jobs
    .map((j) => ({ ...j, pending: pendingMap.get(j.id) ?? 0 }))
    .filter((j) => j.pending > 0)
    .sort((a, b) => b.pending - a.pending);

  const stats = {
    active: jobs.filter((j) => j.status === "active").length,
    totalApplicants: jobs.reduce((s, j) => s + j.applicant_count, 0),
    shortlisted: await Application.countDocuments({
      job_id: { $in: jobIds },
      status: "shortlisted",
    }),
    hired: await Application.countDocuments({
      job_id: { $in: jobIds },
      status: "hired",
    }),
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Your jobs</h1>
        <Link
          href="/post-job"
          className="px-4 py-2.5 rounded-full text-white text-sm font-medium"
          style={{ background: "var(--signal)" }}
        >
          + Post a job
        </Link>
      </div>

      <div className="grid grid-cols-4 gap-3 mb-6">
        <Stat label="Active" value={stats.active} />
        <Stat label="Applicants" value={stats.totalApplicants} />
        <Stat label="Shortlisted" value={stats.shortlisted} />
        <Stat label="Hired" value={stats.hired} />
      </div>

      <DashboardNotifications />

      {needsAttention.length > 0 && (
        <section
          className="rounded-2xl border p-5 mb-6"
          style={{ borderColor: "var(--line)", background: "#FBF1DD" }}
        >
          <h2 className="font-semibold mb-3">Needs your attention</h2>
          <ul className="space-y-2">
            {needsAttention.map((j) => (
              <li key={j.id}>
                <Link
                  href={`/jobs/${j.id}/applicants`}
                  className="flex items-center justify-between text-sm hover:underline"
                >
                  <span>{j.title}</span>
                  <span className="font-medium">
                    {j.pending} unreviewed applicant{j.pending === 1 ? "" : "s"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {jobs.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center"
          style={{ borderColor: "var(--line)", background: "white" }}
        >
          <p className="font-medium mb-1">You haven’t posted a job yet.</p>
          <p className="text-neutral-600 mb-4">
            Post your first job and set its location so nearby candidates can find it.
          </p>
          <Link
            href="/post-job"
            className="inline-block px-6 py-3 rounded-full text-white font-medium"
            style={{ background: "var(--signal)" }}
          >
            Post a job
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {jobs.map((j) => (
            <JobRowCard key={j.id} job={j} />
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div
      className="rounded-2xl border p-3 text-center"
      style={{ borderColor: "var(--line)", background: "white" }}
    >
      <p className="text-xl font-semibold">{value}</p>
      <p className="text-xs text-neutral-600">{label}</p>
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  active: "var(--signal)",
  paused: "var(--marigold)",
  closed: "#6b6b64",
  expired: "#b3423e",
  draft: "#6b6b64",
};

function JobRowCard({ job }: { job: JobRow }) {
  return (
    <div
      className="rounded-2xl border p-4 flex items-center justify-between gap-3"
      style={{ borderColor: "var(--line)", background: "white" }}
    >
      <div>
        <div className="flex items-center gap-2 mb-1">
          <p className="font-medium">{job.title}</p>
          <span
            className="px-2 py-0.5 rounded-full text-xs font-medium text-white"
            style={{ background: STATUS_COLORS[job.status] ?? "#6b6b64" }}
          >
            {job.status}
          </span>
          {job.flagged && (
            <span className="px-2 py-0.5 rounded-full text-xs font-medium text-white bg-red-600">
              Under review
            </span>
          )}
        </div>
        <p className="text-sm text-neutral-500">
          {job.views} views · {job.applicant_count} applicant
          {job.applicant_count === 1 ? "" : "s"} · posted{" "}
          {new Date(job.created_at).toLocaleDateString()}
        </p>
        {job.flagged && (
          <p className="text-sm text-red-700 mt-1">
            Multiple users reported this listing, so it&apos;s hidden from search while under
            review. If this looks wrong, double-check the listing matches what you intended to
            post.
          </p>
        )}
      </div>
      <div className="flex flex-col items-end gap-2 shrink-0">
        <div className="flex gap-1.5">
          <Link
            href={`/jobs/${job.id}/edit`}
            className="px-3 py-1.5 rounded-full border text-xs font-medium"
            style={{ borderColor: "var(--line)" }}
          >
            Edit
          </Link>
          <Link
            href={`/jobs/${job.id}/applicants`}
            className="px-3 py-1.5 rounded-full border text-xs font-medium"
            style={{ borderColor: "var(--line)" }}
          >
            View applicants
          </Link>
        </div>
        <JobStatusActions jobId={job.id} status={job.status} />
      </div>
    </div>
  );
}
