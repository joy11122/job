import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Application, Job, EmployerProfile, SavedJob, JobSeekerProfile } from "@/lib/models";
import DashboardNotifications from "@/components/DashboardNotifications";

export default async function SeekerDashboard() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "seeker") redirect("/dashboard/employer");

  await connectDB();

  const rawApplications = await Application.find({ seeker_id: session.userId })
    .sort({ created_at: -1 })
    .limit(5)
    .select("_id status job_id")
    .lean();
  const jobIds = [...new Set(rawApplications.map((a) => a.job_id))];
  const jobs = await Job.find({ _id: { $in: jobIds } }).select("_id title employer_id").lean();
  const jobMap = new Map(jobs.map((j) => [String(j._id), j]));
  const employerIds = [...new Set(jobs.map((j) => j.employer_id))];
  const employers = await EmployerProfile.find({ user_id: { $in: employerIds } })
    .select("user_id business_name")
    .lean();
  const employerMap = new Map(employers.map((e) => [e.user_id, e]));

  const applications = rawApplications.map((a) => {
    const job = jobMap.get(a.job_id);
    const employer = job ? employerMap.get(job.employer_id) : undefined;
    return {
      id: String(a._id),
      status: a.status,
      title: job?.title ?? "",
      business_name: employer?.business_name ?? null,
    };
  });

  const savedCount = await SavedJob.countDocuments({ seeker_id: session.userId });

  const profile = await JobSeekerProfile.findOne({ user_id: session.userId }).lean() as
    | Record<string, unknown>
    | null;

  const CHECKLIST: { field: string; label: string }[] = [
    { field: "photo_url", label: "Add a profile photo" },
    { field: "bio", label: "Write a short bio" },
    { field: "skills", label: "List your skills" },
    { field: "experience", label: "Add your work experience" },
    { field: "expected_salary", label: "Set your expected salary" },
    { field: "cv_url", label: "Upload your CV" },
  ];
  const missingItems = CHECKLIST.filter((item) => !profile?.[item.field]);
  const completion = Math.round(
    ((CHECKLIST.length - missingItems.length) / CHECKLIST.length) * 100
  );

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold mb-1">Welcome back, {session.name.split(" ")[0]}</h1>
      <p className="text-neutral-600 mb-6">Here’s what’s happening with your job search.</p>

      <Link
        href="/nearby"
        className="block rounded-2xl border p-5 mb-6 text-center font-medium text-white"
        style={{ background: "var(--signal)", borderColor: "var(--signal)" }}
      >
        📍 Find jobs near me
      </Link>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <StatCard label="Saved jobs" value={savedCount} href="/saved-jobs" />
        <StatCard label="Profile complete" value={`${completion}%`} href="/profile" />
      </div>

      {missingItems.length > 0 && (
        <section
          className="rounded-2xl border p-5 mb-6"
          style={{ borderColor: "var(--line)", background: "white" }}
        >
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-semibold">Finish your profile</h2>
            <span className="text-sm text-neutral-500">{completion}% complete</span>
          </div>
          <p className="text-sm text-neutral-600 mb-3">
            A complete profile gets more responses from employers.
          </p>
          <ul className="space-y-2">
            {missingItems.map((item) => (
              <li key={item.field}>
                <Link
                  href="/profile"
                  className="flex items-center gap-2 text-sm hover:underline"
                >
                  <span
                    className="w-4 h-4 rounded-full border shrink-0"
                    style={{ borderColor: "var(--line)" }}
                  />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <DashboardNotifications />

      <section
        className="rounded-2xl border p-5 mb-6"
        style={{ borderColor: "var(--line)", background: "white" }}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Recent applications</h2>
          <Link href="/applications" className="text-sm underline">
            View all
          </Link>
        </div>
        {applications.length === 0 ? (
          <p className="text-sm text-neutral-600">
            You haven’t applied to any jobs yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {applications.map((a) => (
              <li key={a.id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium">{a.title}</p>
                  <p className="text-neutral-500">{a.business_name ?? "Local business"}</p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value, href }: { label: string; value: string | number; href: string }) {
  return (
    <Link
      href={href}
      className="rounded-2xl border p-4"
      style={{ borderColor: "var(--line)", background: "white" }}
    >
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-sm text-neutral-600">{label}</p>
    </Link>
  );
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

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className="px-2.5 py-1 rounded-full text-xs font-medium text-white"
      style={{ background: STATUS_COLORS[status] ?? "#6b6b64" }}
    >
      {status}
    </span>
  );
}
