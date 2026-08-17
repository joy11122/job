import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Job, Application, User, JobSeekerProfile } from "@/lib/models";
import StatusControl from "./StatusControl";

interface ApplicantRow {
  id: string;
  status: string;
  cover_message: string | null;
  cv_url: string | null;
  created_at: string;
  seeker_id: string;
  name: string;
  email: string;
  phone: string | null;
  skills: string | null;
  experience: string | null;
  photo_url: string | null;
}

export default async function ApplicantsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  await connectDB();
  const jobDoc = await Job.findById(id).select("_id title employer_id").lean().catch(() => null);
  if (!jobDoc) notFound();
  const job = { id: String(jobDoc._id), title: jobDoc.title, employer_id: jobDoc.employer_id };

  // Never expose applicant data to anyone but the owning employer or admin.
  if (job.employer_id !== session.userId && session.role !== "admin") {
    redirect("/dashboard/employer");
  }

  const apps = await Application.find({ job_id: id }).sort({ created_at: -1 }).lean();
  const seekerIds = [...new Set(apps.map((a) => a.seeker_id))];
  const users = await User.find({ _id: { $in: seekerIds } })
    .select("_id name email phone")
    .lean();
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const profiles = await JobSeekerProfile.find({ user_id: { $in: seekerIds } })
    .select("user_id skills experience photo_url")
    .lean();
  const profileMap = new Map(profiles.map((p) => [p.user_id, p]));

  const applicants: ApplicantRow[] = apps.map((a) => {
    const u = userMap.get(a.seeker_id);
    const p = profileMap.get(a.seeker_id);
    return {
      id: String(a._id),
      status: a.status,
      cover_message: a.cover_message ?? null,
      cv_url: a.cv_url ?? null,
      created_at:
        (a.created_at as unknown as Date)?.toISOString?.() ?? String(a.created_at),
      seeker_id: a.seeker_id,
      name: u?.name ?? "",
      email: u?.email ?? "",
      phone: u?.phone ?? null,
      skills: p?.skills ?? null,
      experience: p?.experience ?? null,
      photo_url: p?.photo_url ?? null,
    };
  });

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold mb-1">Applicants</h1>
      <p className="text-neutral-600 mb-6">{job.title}</p>

      {applicants.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center"
          style={{ borderColor: "var(--line)", background: "white" }}
        >
          <p className="text-neutral-600">No applications yet.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {applicants.map((a) => (
            <div
              key={a.id}
              className="rounded-2xl border p-4"
              style={{ borderColor: "var(--line)", background: "white" }}
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-medium">{a.name}</p>
                  <p className="text-sm text-neutral-500">
                    {a.email}
                    {a.phone ? ` · ${a.phone}` : ""}
                  </p>
                </div>
                <span className="text-xs text-neutral-500">
                  {new Date(a.created_at).toLocaleDateString()}
                </span>
              </div>
              {a.skills && (
                <p className="text-sm text-neutral-700 mb-1">Skills: {a.skills}</p>
              )}
              {a.cover_message && (
                <p className="text-sm text-neutral-700 mb-2 italic">
                  “{a.cover_message}”
                </p>
              )}
              <div className="flex items-center justify-between mt-3">
                {a.cv_url ? (
                  // Supabase's own `?download` param forces a real download —
                  // plain `target="_blank"` just opens the file inline.
                  <a
                    href={`${a.cv_url}${a.cv_url.includes("?") ? "&" : "?"}download=${encodeURIComponent(a.name || "cv")}.${a.cv_url.split(".").pop()?.split(/[?#]/)[0] || "pdf"}`}
                    className="text-sm underline"
                  >
                    Download CV
                  </a>
                ) : (
                  <span className="text-sm text-neutral-400">No CV uploaded</span>
                )}
                <StatusControl applicationId={a.id} currentStatus={a.status} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
