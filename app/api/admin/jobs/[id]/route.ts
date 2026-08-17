import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Job, Report } from "@/lib/models";
import { requireAdmin } from "@/lib/admin";

const patchSchema = z.object({
  action: z.enum(["restore", "remove"]),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin();
  if (gate instanceof NextResponse) return gate;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 }
    );
  }

  await connectDB();

  const job = await Job.findById(id);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  if (parsed.data.action === "restore") {
    job.flagged = false;
    job.status = "active";
  } else {
    job.flagged = true;
    job.status = "closed";
  }
  await job.save();

  // Resolving the job resolves every open report against it too — an
  // admin who's already decided the job's fate doesn't need to click
  // through each duplicate report from separate users one at a time.
  await Report.updateMany(
    { job_id: id, status: "open" },
    { $set: { status: parsed.data.action === "restore" ? "dismissed" : "reviewed" } }
  );

  return NextResponse.json({ ok: true });
}
