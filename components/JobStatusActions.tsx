"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const TRANSITIONS: Record<string, { label: string; next: string }[]> = {
  active: [
    { label: "Pause", next: "paused" },
    { label: "Close", next: "closed" },
  ],
  paused: [
    { label: "Activate", next: "active" },
    { label: "Close", next: "closed" },
  ],
  closed: [{ label: "Reopen", next: "active" }],
  expired: [{ label: "Reopen", next: "active" }],
  draft: [{ label: "Publish", next: "active" }],
};

export default function JobStatusActions({ jobId, status }: { jobId: string; status: string }) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(next: string) {
    setPending(next);
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Couldn't update this job.");
        return;
      }
      // Dashboard is a server component — refresh to pull the new status
      // instead of trying to keep a duplicate copy of server state here.
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setPending(null);
    }
  }

  const actions = TRANSITIONS[status] ?? [];

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-1.5">
        {actions.map((a) => (
          <button
            key={a.next}
            onClick={() => setStatus(a.next)}
            disabled={pending !== null}
            className="px-3 py-1.5 rounded-full border text-xs font-medium disabled:opacity-60"
            style={{ borderColor: "var(--line)" }}
          >
            {pending === a.next ? "…" : a.label}
          </button>
        ))}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
