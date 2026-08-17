import { connectDB } from "@/lib/db";
import { Job, EmployerProfile, SavedJob } from "@/lib/models";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import ApplyPanel from "./ApplyPanel";
import ReportJobButton from "@/components/ReportJobButton";
import JobLocationMap from "@/components/JobLocationMap";

interface JobDetail {
  id: string;
  title: string;
  description: string;
  responsibilities: string | null;
  requirements: string | null;
  salary_min: number | null;
  salary_max: number | null;
  job_type: string | null;
  experience_required: string | null;
  working_hours: string | null;
  application_deadline: string | null;
  address: string | null;
  city: string | null;
  lat: number;
  lng: number;
  status: string;
  created_at: string;
  business_name: string | null;
  verified: number | null;
  flagged: boolean;
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await connectDB();
  const jobDoc = await Job.findById(id).lean().catch(() => null);
  if (!jobDoc) notFound();
  const employer = await EmployerProfile.findOne({ user_id: jobDoc.employer_id })
    .select("business_name verified")
    .lean();

  const session = await getSession();
  const alreadySaved = session
    ? Boolean(
        await SavedJob.exists({ seeker_id: session.userId, job_id: id }).catch(() => null)
      )
    : false;

  const job: JobDetail = {
    id: String(jobDoc._id),
    title: jobDoc.title,
    description: jobDoc.description,
    responsibilities: jobDoc.responsibilities ?? null,
    requirements: jobDoc.requirements ?? null,
    salary_min: jobDoc.salary_min ?? null,
    salary_max: jobDoc.salary_max ?? null,
    job_type: jobDoc.job_type ?? null,
    experience_required: jobDoc.experience_required ?? null,
    working_hours: jobDoc.working_hours ?? null,
    application_deadline: jobDoc.application_deadline ?? null,
    address: jobDoc.address ?? null,
    city: jobDoc.city ?? null,
    lat: jobDoc.lat,
    lng: jobDoc.lng,
    status: jobDoc.status,
    created_at:
      (jobDoc.created_at as unknown as Date)?.toISOString?.() ?? String(jobDoc.created_at),
    business_name: employer?.business_name ?? null,
    verified: employer?.verified ? 1 : 0,
    flagged: Boolean(jobDoc.flagged),
  };

  const salary =
    job.salary_min != null || job.salary_max != null
      ? `৳${(job.salary_min ?? job.salary_max)?.toLocaleString()}${
          job.salary_max != null && job.salary_min != null
            ? ` – ৳${job.salary_max.toLocaleString()}`
            : ""
        }`
      : null;

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <p className="text-sm font-medium text-neutral-500 mb-1">
        {job.business_name ?? "Local business"}
        {job.verified ? (
          <span className="ml-2" style={{ color: "var(--signal)" }}>
            ✓ Verified employer
          </span>
        ) : null}
      </p>
      <h1 className="text-3xl font-semibold mb-3">{job.title}</h1>

      <div className="flex flex-wrap gap-3 text-sm text-neutral-600 mb-6">
        {salary && <span className="font-medium text-[var(--ink)]">{salary}</span>}
        {job.city && <span>📍 {job.city}</span>}
        {job.job_type && <span>🕐 {job.job_type}</span>}
        {job.experience_required && <span>· {job.experience_required}</span>}
      </div>

      {job.status !== "active" && (
        <p className="mb-4 text-sm px-3 py-2 rounded-lg bg-amber-50 text-amber-800">
          This job is currently {job.status} and may not be accepting applications.
        </p>
      )}

      {job.flagged && (
        <p className="mb-4 text-sm px-3 py-2 rounded-lg bg-red-50 text-red-800">
          This listing has been reported by multiple users and is under review. Proceed with
          caution.
        </p>
      )}

      <section className="mb-6">
        <h2 className="font-semibold mb-2">Description</h2>
        <p className="text-neutral-700 whitespace-pre-wrap">{job.description}</p>
      </section>

      {job.responsibilities && (
        <section className="mb-6">
          <h2 className="font-semibold mb-2">Responsibilities</h2>
          <p className="text-neutral-700 whitespace-pre-wrap">{job.responsibilities}</p>
        </section>
      )}

      {job.requirements && (
        <section className="mb-6">
          <h2 className="font-semibold mb-2">Requirements</h2>
          <p className="text-neutral-700 whitespace-pre-wrap">{job.requirements}</p>
        </section>
      )}

      <section className="mb-6">
        <h2 className="font-semibold mb-2">Location</h2>
        <p className="text-neutral-700 mb-2">{job.address ?? "Location provided on the map"}</p>
        <JobLocationMap lat={job.lat} lng={job.lng} label={job.title} />
      </section>

      {job.working_hours && (
        <p className="text-sm text-neutral-600 mb-1">🕐 Working hours: {job.working_hours}</p>
      )}
      {job.application_deadline && (
        <p className="text-sm text-neutral-600 mb-6">
          Apply by {new Date(job.application_deadline).toLocaleDateString()}
        </p>
      )}

      <ApplyPanel jobId={job.id} jobStatus={job.status} initialSaved={alreadySaved} />

      <div className="mt-4 text-center">
        <ReportJobButton jobId={job.id} />
      </div>
    </div>
  );
}
