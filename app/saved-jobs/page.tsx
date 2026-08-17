import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { SavedJob, Job, EmployerProfile } from "@/lib/models";
import SavedJobsList from "./SavedJobsList";

interface SavedJobRow {
  saved_id: string;
  id: string;
  title: string;
  business_name: string | null;
  logo_url: string | null;
  salary_min: number | null;
  salary_max: number | null;
  job_type: string | null;
}

export default async function SavedJobsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  await connectDB();
  const savedRows = await SavedJob.find({ seeker_id: session.userId })
    .sort({ created_at: -1 })
    .lean();
  const jobIds = [...new Set(savedRows.map((s) => s.job_id))];
  const jobDocs = await Job.find({ _id: { $in: jobIds } })
    .select("_id title employer_id salary_min salary_max job_type")
    .lean();
  const jobMap = new Map(jobDocs.map((j) => [String(j._id), j]));
  const employerIds = [...new Set(jobDocs.map((j) => j.employer_id))];
  const employers = await EmployerProfile.find({ user_id: { $in: employerIds } })
    .select("user_id business_name logo_url")
    .lean();
  const employerMap = new Map(employers.map((e) => [e.user_id, e]));

  const jobs: SavedJobRow[] = savedRows
    .map((s) => {
      const job = jobMap.get(s.job_id);
      if (!job) return null;
      const employer = employerMap.get(job.employer_id);
      return {
        saved_id: String(s._id),
        id: String(job._id),
        title: job.title,
        business_name: employer?.business_name ?? null,
        logo_url: employer?.logo_url ?? null,
        salary_min: job.salary_min ?? null,
        salary_max: job.salary_max ?? null,
        job_type: job.job_type ?? null,
      };
    })
    .filter((j): j is SavedJobRow => j !== null);

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold mb-6">Saved jobs</h1>

      {jobs.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center"
          style={{ borderColor: "var(--line)", background: "white" }}
        >
          <p className="font-medium mb-1">No saved jobs yet.</p>
          <p className="text-neutral-600 mb-4">
            Tap the heart on any job to save it here for later.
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
        <SavedJobsList
          initialJobs={jobs.map((j) => ({
            savedId: j.saved_id,
            id: j.id,
            title: j.title,
            businessName: j.business_name,
            logoUrl: j.logo_url,
            salaryMin: j.salary_min,
            salaryMax: j.salary_max,
            jobType: j.job_type,
          }))}
        />
      )}
    </div>
  );
}
