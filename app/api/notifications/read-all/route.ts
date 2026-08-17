import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Notification } from "@/lib/models";
import { getSession } from "@/lib/auth";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  await connectDB();
  await Notification.updateMany(
    { user_id: session.userId, read: false },
    { $set: { read: true } }
  );

  return NextResponse.json({ ok: true });
}
