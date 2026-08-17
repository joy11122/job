import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Notification } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { withIds } from "@/lib/serialize";

const PAGE_SIZE = 20;

// GET /api/notifications — the signed-in user's own notifications, newest
// first. Supports simple "load more" pagination via ?before=<ISO date>
// (cursor-based on created_at, since offset pagination gets inconsistent
// once new notifications keep arriving between page loads).
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const before = searchParams.get("before");

  await connectDB();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: Record<string, any> = { user_id: session.userId };
  if (before) {
    const beforeDate = new Date(before);
    if (!isNaN(beforeDate.getTime())) {
      filter.created_at = { $lt: beforeDate };
    }
  }

  const notifications = await Notification.find(filter)
    .sort({ created_at: -1 })
    .limit(PAGE_SIZE)
    .lean();

  const unreadCount = await Notification.countDocuments({
    user_id: session.userId,
    read: false,
  });

  return NextResponse.json({
    notifications: withIds(notifications),
    unreadCount,
    hasMore: notifications.length === PAGE_SIZE,
  });
}
