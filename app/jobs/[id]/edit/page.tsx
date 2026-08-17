import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Job } from "@/lib/models";
import EditJobForm from "./EditJobForm";

const JOB_TYPES = ["full-time", "part-time", "internship", "freelance"] as const;
type JobType = (typeof JOB_TYPES)[number];

// Job.job_type is stored as a plain string in Mongo (see lib/models/Job.ts),
// so it isn't narrowed to the literal union EditJobForm expects. Validate
// it here rather than casting, so a stray/legacy value falls back to a
// sane default instead of the form silently rendering nothing selected.
function toJobType(value: string | null | undefined): JobType {
  return (JOB_TYPES as readonly string[]).includes(value ?? "")
    ? (value as JobType)
    : "full-time";
}

export default async function EditJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  await connectDB();
  // Deliberately not using GET /api/jobs/[id] here — that route increments
  // the job's view count on every call, which would be wrong for an
  // employer just opening their own edit form.
  const job = await Job.findById(id).lean().catch(() => null);
  if (!job) notFound();

  if (job.employer_id !== session.userId && session.role !== "admin") {
    redirect("/dashboard/employer");
  }

  return (
    <EditJobForm
      job={{
        id: String(job._id),
        title: job.title,
        description: job.description,
        categoryId: job.category_id ?? "",
        responsibilities: job.responsibilities ?? "",
        requirements: job.requirements ?? "",
        salaryMin: job.salary_min ?? "",
        salaryMax: job.salary_max ?? "",
        jobType: toJobType(job.job_type),
        workingHours: job.working_hours ?? "",
        contactPhone: job.contact_phone ?? "",
        contactEmail: job.contact_email ?? "",
        address: job.address ?? "",
        city: job.city ?? "",
        lat: job.lat,
        lng: job.lng,
      }}
    />
  );
}
