import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Application, Job, Notification } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { withId } from "@/lib/serialize";

const EMPLOYER_STATUSES = [
  "applied",
  "viewed",
  "shortlisted",
  "interview",
  "rejected",
  "hired",
];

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
  const application = await Application.findById(id).lean().catch(() => null);
  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }
  const job = await Job.findById(application.job_id).select("employer_id").lean();
  const employerId = job?.employer_id;

  const body = await req.json().catch(() => ({}));
  const { status } = body;

  const isOwningEmployer = employerId === session.userId;
  const isOwningSeeker = application.seeker_id === session.userId;

  if (status === "withdrawn") {
    if (!isOwningSeeker) {
      return NextResponse.json(
        { error: "Only the applicant can withdraw an application" },
        { status: 403 }
      );
    }
  } else if (EMPLOYER_STATUSES.includes(status)) {
    if (!isOwningEmployer && session.role !== "admin") {
      return NextResponse.json(
        { error: "Only the job's employer can update this status" },
        { status: 403 }
      );
    }
  } else {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const updated = await Application.findByIdAndUpdate(
    id,
    { $set: { status } },
    { new: true }
  ).lean();

  if (isOwningEmployer) {
    await Notification.create({
      user_id: application.seeker_id,
      type: "application_status",
      message: `Your application status changed to: ${status}`,
    });
  }

  return NextResponse.json({ application: updated ? withId(updated) : null });
}
