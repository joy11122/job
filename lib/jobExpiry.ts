import { connectDB } from "./db";
import { Job } from "./models";

/**
 * Whether a job's application_deadline has passed as of `now`. Pure and
 * timezone-agnostic (deadlines are stored as ISO date strings) so it's
 * cheap to unit test without touching the database.
 */
export function isPastDeadline(
  deadline: string | null | undefined,
  now: Date = new Date()
): boolean {
  if (!deadline) return false;
  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() < now.getTime();
}

/**
 * Flips every "active" job whose deadline has passed to status="expired".
 * Only touches "active" jobs — a paused/draft/closed job isn't implicitly
 * reactivated by this sweep, and a job that's already "expired" is a
 * no-op match. Meant to run on a schedule (see
 * app/api/cron/expire-jobs/route.ts), not on every request — the nearby
 * and browse queries also filter out past-deadline jobs directly so
 * search results stay correct in the window between sweeps.
 */
export async function expireOverdueJobs(now: Date = new Date()): Promise<number> {
  await connectDB();
  const result = await Job.updateMany(
    {
      status: "active",
      application_deadline: { $ne: null, $lt: now.toISOString() },
    },
    { $set: { status: "expired" } }
  );
  return result.modifiedCount ?? 0;
}
