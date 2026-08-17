import { NextRequest, NextResponse } from "next/server";
import { expireOverdueJobs } from "@/lib/jobExpiry";

/**
 * Scheduled by vercel.json to run once a day. Vercel Cron calls this with
 * an `Authorization: Bearer <CRON_SECRET>` header automatically when
 * CRON_SECRET is set as an env var — see
 * https://vercel.com/docs/cron-jobs/manage-cron-jobs#securing-cron-jobs.
 * Without CRON_SECRET set, the check is skipped so local dev / manual
 * testing still works — don't deploy to production without setting it.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const expiredCount = await expireOverdueJobs();
  return NextResponse.json({ ok: true, expiredCount });
}
