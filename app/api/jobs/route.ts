import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Job, EmployerProfile, User } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { jobCreateSchema } from "@/lib/validation";
import { withId } from "@/lib/serialize";

// GET /api/jobs — general (non-location) listing, used by the city-browse
// page, employer dashboards, and admin. Job seekers doing the core
// "near me" flow should hit /api/jobs/nearby instead.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const employerId = searchParams.get("employerId");
  const status = searchParams.get("status");
  const city = searchParams.get("city");
  const q = searchParams.get("q");
  // Clamp rather than reject bad page/pageSize input — this is a browse
  // listing, not a form submission, so a stray ?page=abc should just fall
  // back to page 1 instead of erroring the whole request.
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(
    50,
    Math.max(1, parseInt(searchParams.get("pageSize") ?? "20", 10) || 20)
  );

  await connectDB();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: Record<string, any> = {};
  if (employerId) {
    filter.employer_id = employerId;
  }
  if (status) {
    filter.status = status;
  } else if (!employerId) {
    // Public/browse requests default to active jobs only; employers
    // viewing their own listings via employerId see every status.
    filter.status = "active";
  }
  if (!employerId) {
    // Same reasoning as findNearbyJobs: keep flagged listings out of
    // public discovery while under review, but an employer checking their
    // own dashboard should still see (and be able to respond to) theirs.
    filter.flagged = { $ne: true };
  }
  if (city) {
    filter.city = city;
  }
  if (q) {
    const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$and = [
      ...(filter.$and ?? []),
      { $or: [{ title: re }, { description: re }] },
    ];
  }
  if (!employerId && !status) {
    // Public browse (not an employer viewing their own dashboard, and no
    // explicit status filter) should hide jobs whose deadline has passed
    // even if the expiration cron (see lib/jobExpiry.ts) hasn't swept them
    // to status="expired" yet — same reasoning as findNearbyJobs.
    filter.$and = [
      ...(filter.$and ?? []),
      {
        $or: [
          { application_deadline: null },
          { application_deadline: { $gte: new Date().toISOString() } },
        ],
      },
    ];
  }

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .sort({ created_at: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Job.countDocuments(filter),
  ]);

  const employerIds = [...new Set(jobs.map((j) => j.employer_id))];
  const employerProfiles = await EmployerProfile.find({ user_id: { $in: employerIds } })
    .select("user_id business_name logo_url verified")
    .lean();
  const employerMap = new Map(employerProfiles.map((e) => [e.user_id, e]));

  const jobsWithEmployer = jobs.map((j) => {
    const employer = employerMap.get(j.employer_id);
    return {
      ...withId(j),
      business_name: employer?.business_name ?? null,
      logo_url: employer?.logo_url ?? null,
      verified: employer?.verified ?? false,
    };
  });

  return NextResponse.json({
    jobs: jobsWithEmployer,
    total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
  });
}

// POST /api/jobs — create a job. Employers only. Location is required
// before a job can be published, per the product's location-required rule.
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (session.role !== "employer") {
    return NextResponse.json(
      { error: "Only employer accounts can post jobs" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = jobCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid job data", details: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const d = parsed.data;

  await connectDB();

  const employer = await User.findById(session.userId).select("email_verified").lean();
  if (!employer?.email_verified) {
    return NextResponse.json(
      { error: "Please verify your email address before posting a job" },
      { status: 403 }
    );
  }

  const job = await Job.create({
    employer_id: session.userId,
    title: d.title,
    category_id: d.categoryId ?? null,
    description: d.description,
    responsibilities: d.responsibilities ?? null,
    requirements: d.requirements ?? null,
    salary_min: d.salaryMin ?? null,
    salary_max: d.salaryMax ?? null,
    salary_type: d.salaryType ?? null,
    job_type: d.jobType,
    experience_required: d.experienceRequired ?? null,
    working_hours: d.workingHours ?? null,
    vacancies: d.vacancies,
    application_deadline: d.applicationDeadline ?? null,
    contact_phone: d.contactPhone || null,
    contact_email: d.contactEmail || null,
    address: d.address ?? null,
    city: d.city,
    lat: d.lat,
    lng: d.lng,
    status: "active",
  });

  return NextResponse.json({ job: withId(job.toObject()) }, { status: 201 });
}
