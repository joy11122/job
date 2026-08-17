import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Notification } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { withId } from "@/lib/serialize";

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
  const notification = await Notification.findById(id).lean().catch(() => null);
  if (!notification || notification.user_id !== session.userId) {
    return NextResponse.json({ error: "Notification not found" }, { status: 404 });
  }

  const updated = await Notification.findByIdAndUpdate(
    id,
    { $set: { read: true } },
    { new: true }
  ).lean();

  return NextResponse.json({ notification: updated ? withId(updated) : null });
}
