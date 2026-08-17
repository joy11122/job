import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Notification } from "@/lib/models";
import { getSession } from "@/lib/auth";

// Separate from GET /api/notifications on purpose — the navbar bell polls
// this every so often to update its badge, and there's no reason for that
// poll to pull down full notification bodies each time.
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ unreadCount: 0 });
  }

  await connectDB();
  const unreadCount = await Notification.countDocuments({
    user_id: session.userId,
    read: false,
  });

  return NextResponse.json({ unreadCount });
}
