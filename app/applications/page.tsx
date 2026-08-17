import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Application, Job, EmployerProfile } from "@/lib/models";
import WithdrawButton from "./WithdrawButton";

interface ApplicationRow {
  id: string;
  status: string;
  created_at: string;
  job_id: string;
  title: string;
  business_name: string | null;
}

const STATUS_COLORS: Record<string, string> = {
  applied: "#6b6b64",
  viewed: "var(--harbor)",
  shortlisted: "var(--marigold)",
  interview: "var(--marigold)",
  hired: "var(--signal)",
  rejected: "#b3423e",
  withdrawn: "#6b6b64",
};

export default async function ApplicationsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  await connectDB();
  const rawApplications = await Application.find({ seeker_id: session.userId })
    .sort({ created_at: -1 })
    .lean();
  const jobIds = [...new Set(rawApplications.map((a) => a.job_id))];
  const jobs = await Job.find({ _id: { $in: jobIds } }).select("_id title employer_id").lean();
  const jobMap = new Map(jobs.map((j) => [String(j._id), j]));
  const employerIds = [...new Set(jobs.map((j) => j.employer_id))];
  const employers = await EmployerProfile.find({ user_id: { $in: employerIds } })
    .select("user_id business_name")
    .lean();
  const employerMap = new Map(employers.map((e) => [e.user_id, e]));

  const applications: ApplicationRow[] = rawApplications.map((a) => {
    const job = jobMap.get(a.job_id);
    const employer = job ? employerMap.get(job.employer_id) : undefined;
    return {
      id: String(a._id),
      status: a.status,
      created_at:
        (a.created_at as unknown as Date)?.toISOString?.() ?? String(a.created_at),
      job_id: a.job_id,
      title: job?.title ?? "",
      business_name: employer?.business_name ?? null,
    };
  });

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold mb-6">Your applications</h1>

      {applications.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center"
          style={{ borderColor: "var(--line)", background: "white" }}
        >
          <p className="font-medium mb-1">No applications yet.</p>
          <p className="text-neutral-600 mb-4">
            Jobs you apply to will show up here so you can track their status.
          </p>
          <Link
            href="/nearby"
            className="inline-block px-6 py-3 rounded-full text-white font-medium"
            style={{ background: "var(--signal)" }}
          >
            📍 Find jobs near me
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {applications.map((a) => (
            <div
              key={a.id}
              className="rounded-2xl border p-4 flex items-center justify-between"
              style={{ borderColor: "var(--line)", background: "white" }}
            >
              <div>
                <Link href={`/jobs/${a.job_id}`} className="font-medium hover:underline">
                  {a.title}
                </Link>
                <p className="text-sm text-neutral-500">
                  {a.business_name ?? "Local business"} · applied{" "}
                  {new Date(a.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="px-2.5 py-1 rounded-full text-xs font-medium text-white"
                  style={{ background: STATUS_COLORS[a.status] ?? "#6b6b64" }}
                >
                  {a.status}
                </span>
                {["applied", "viewed"].includes(a.status) && (
                  <WithdrawButton applicationId={a.id} />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
