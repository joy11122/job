import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Report, Job } from "@/lib/models";
import { requireAdmin } from "@/lib/admin";

const patchSchema = z.object({
  status: z.enum(["reviewed", "dismissed"]),
  // What to do to the job this report points at, at the same time:
  //  - "remove"  → keep it flagged/closed (confirms the report was valid)
  //  - "restore" → clear flagged and set status back to active
  //  - omitted   → leave the job as-is, just resolve this one report
  jobAction: z.enum(["remove", "restore"]).optional(),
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

  const report = await Report.findById(id);
  if (!report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  report.status = parsed.data.status;
  await report.save();

  if (parsed.data.jobAction === "restore") {
    await Job.updateOne(
      { _id: report.job_id },
      { $set: { flagged: false, status: "active" } }
    );
  } else if (parsed.data.jobAction === "remove") {
    await Job.updateOne(
      { _id: report.job_id },
      { $set: { flagged: true, status: "closed" } }
    );
  }

  return NextResponse.json({ ok: true });
}
