import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { SavedJob } from "@/lib/models";
import { getSession } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: jobId } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  await connectDB();
  try {
    await SavedJob.create({ seeker_id: session.userId, job_id: jobId });
  } catch {
    // Unique index — already saved, treat as success (idempotent).
  }
  return NextResponse.json({ saved: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: jobId } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  await connectDB();
  await SavedJob.deleteOne({ seeker_id: session.userId, job_id: jobId });
  return NextResponse.json({ saved: false });
}
