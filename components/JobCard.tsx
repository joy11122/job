"use client";

import Link from "next/link";
import { useState } from "react";

export interface JobCardData {
  id: string;
  title: string;
  businessName: string | null;
  logoUrl?: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  jobType: string | null;
  distanceLabel?: string;
  /** Whether the current signed-in seeker has already saved this job. */
  saved?: boolean;
}

function formatSalary(min: number | null, max: number | null) {
  if (min == null && max == null) return null;
  const fmt = (n: number) => `৳${n.toLocaleString("en-US")}`;
  if (min != null && max != null) return `${fmt(min)} – ${fmt(max)}`;
  return fmt((min ?? max) as number);
}

export default function JobCard({
  job,
  onSavedChange,
}: {
  job: JobCardData;
  /** Called after a successful save/unsave — lets a parent list (e.g.
   * the saved-jobs page) remove the card when it's unsaved. */
  onSavedChange?: (jobId: string, saved: boolean) => void;
}) {
  const salary = formatSalary(job.salaryMin, job.salaryMax);
  const [saved, setSaved] = useState(job.saved ?? false);
  const [pending, setPending] = useState(false);
  const [authError, setAuthError] = useState(false);

  async function toggleSave() {
    if (pending) return;
    setAuthError(false);
    setPending(true);
    const nextSaved = !saved;
    try {
      const res = await fetch(`/api/jobs/${job.id}/save`, {
        method: nextSaved ? "POST" : "DELETE",
      });
      if (!res.ok) {
        if (res.status === 401) setAuthError(true);
        return;
      }
      setSaved(nextSaved);
      onSavedChange?.(job.id, nextSaved);
    } catch {
      // Network error — leave the heart as it was, silently.
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className="rounded-2xl border bg-white p-4 flex flex-col gap-2 shadow-sm"
      style={{ borderColor: "var(--line)" }}
    >
      <div className="flex items-center gap-2">
        {job.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={job.logoUrl}
            alt={job.businessName ?? "Business logo"}
            className="w-8 h-8 rounded-lg object-cover shrink-0 border"
            style={{ borderColor: "var(--line)" }}
          />
        ) : (
          <span
            className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-xs font-semibold text-neutral-500"
            style={{ background: "var(--line)" }}
          >
            {(job.businessName ?? "?").charAt(0).toUpperCase()}
          </span>
        )}
        <p className="text-xs font-medium text-neutral-500">
          {job.businessName ?? "Local business"}
        </p>
      </div>
      <h3 className="text-lg font-semibold leading-tight">{job.title}</h3>
      {salary && <p className="text-sm font-medium">{salary}</p>}
      <div className="flex items-center gap-3 text-sm text-neutral-600">
        {job.distanceLabel && (
          <span className="flex items-center gap-1" style={{ color: "var(--harbor)" }}>
            📍 {job.distanceLabel}
          </span>
        )}
        {job.jobType && <span>🕐 {job.jobType}</span>}
      </div>
      <div className="flex items-center justify-between pt-2">
        <Link
          href={`/jobs/${job.id}`}
          className="px-4 py-2 rounded-full text-sm font-medium text-white"
          style={{ background: "var(--signal)" }}
        >
          View job
        </Link>
        <button
          type="button"
          aria-label={saved ? "Unsave job" : "Save job"}
          aria-pressed={saved}
          onClick={toggleSave}
          disabled={pending}
          className="text-xl disabled:opacity-60"
          style={{ color: saved ? "var(--marigold)" : "#a3a39c" }}
        >
          {saved ? "♥" : "♡"}
        </button>
      </div>
      {authError && (
        <p className="text-xs text-right" style={{ color: "#b3423e" }}>
          <Link href="/login" className="underline">
            Log in
          </Link>{" "}
          to save jobs.
        </p>
      )}
    </div>
  );
}
