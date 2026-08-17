"use client";

import { useState } from "react";
import JobCard, { JobCardData } from "@/components/JobCard";

export default function SavedJobsList({
  initialJobs,
}: {
  initialJobs: (JobCardData & { savedId: string })[];
}) {
  const [jobs, setJobs] = useState(initialJobs);

  function handleSavedChange(jobId: string, saved: boolean) {
    if (!saved) {
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
    }
  }

  if (jobs.length === 0) {
    return (
      <div
        className="rounded-2xl border p-8 text-center"
        style={{ borderColor: "var(--line)", background: "white" }}
      >
        <p className="font-medium">Nothing saved anymore.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {jobs.map((j) => (
        <JobCard key={j.savedId} job={{ ...j, saved: true }} onSavedChange={handleSavedChange} />
      ))}
    </div>
  );
}
