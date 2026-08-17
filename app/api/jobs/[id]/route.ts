import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Job, EmployerProfile } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { withId } from "@/lib/serialize";
import { z } from "zod";
import { objectIdString } from "@/lib/validation";

const bdPhone = /^(?:\+?880|0)1[3-9]\d{8}$/;

const jobUpdateSchema = z.object({
  title: z.string().min(3).max(150).optional(),
  categoryId: objectIdString.optional().or(z.literal("")),
  description: z.string().min(10).optional(),
  responsibilities: z.string().optional().or(z.literal("")),
  requirements: z.string().optional().or(z.literal("")),
  salaryMin: z.number().int().nonnegative().nullable().optional(),
  salaryMax: z.number().int().nonnegative().nullable().optional(),
  jobType: z.enum(["full-time", "part-time", "internship", "freelance"]).optional(),
  workingHours: z.string().optional().or(z.literal("")),
  contactPhone: z.string().regex(bdPhone).optional().or(z.literal("")),
  contactEmail: z.string().email().optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
  city: z.string().min(2).max(50).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

const FIELD_MAP: Record<string, string> = {
  title: "title",
  categoryId: "category_id",
  description: "description",
  responsibilities: "responsibilities",
  requirements: "requirements",
  salaryMin: "salary_min",
  salaryMax: "salary_max",
  jobType: "job_type",
  workingHours: "working_hours",
  contactPhone: "contact_phone",
  contactEmail: "contact_email",
  address: "address",
  city: "city",
  lat: "lat",
  lng: "lng",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await connectDB();

  const job = await Job.findById(id).lean().catch(() => null);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  const employer = await EmployerProfile.findOne({ user_id: job.employer_id })
    .select("business_name logo_url verified")
    .lean();

  await Job.updateOne({ _id: id }, { $inc: { views: 1 } });

  return NextResponse.json({
    job: {
      ...withId(job),
      business_name: employer?.business_name ?? null,
      logo_url: employer?.logo_url ?? null,
      verified: employer?.verified ?? false,
    },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  await connectDB();
  const job = await Job.findById(id).lean().catch(() => null);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  // Authorization is always checked server-side, never trusted from the client.
  if (job.employer_id !== session.userId && session.role !== "admin") {
    return NextResponse.json(
      { error: "You can only manage your own jobs" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const allowedStatuses = ["draft", "active", "paused", "closed", "expired"];
  const update: Record<string, unknown> = {};

  if (body.status !== undefined) {
    if (!allowedStatuses.includes(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    update.status = body.status;
  }

  // Anything besides `status` goes through the same zod schema used at
  // creation (partial, so only submitted fields are validated) — this is
  // the edit-job form's save path, not just a status toggle.
  const { status: _status, ...rest } = body;
  if (Object.keys(rest).length > 0) {
    const parsed = jobUpdateSchema.safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid job data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value === undefined) continue;
      const dbField = FIELD_MAP[key];
      if (!dbField) continue;
      // Empty-string optionals (e.g. clearing "contact phone") should
      // save as null, not as a literal empty string in the DB.
      update[dbField] = value === "" ? null : value;
    }
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  const updated = await Job.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
  return NextResponse.json({ job: updated ? withId(updated) : null });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  await connectDB();
  const job = await Job.findById(id).lean().catch(() => null);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  if (job.employer_id !== session.userId && session.role !== "admin") {
    return NextResponse.json(
      { error: "You can only manage your own jobs" },
      { status: 403 }
    );
  }
  await Job.deleteOne({ _id: id });
  return NextResponse.json({ ok: true });
}
