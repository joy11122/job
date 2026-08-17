"use client";

import { useState } from "react";

export default function ApplyPanel({
  jobId,
  jobStatus,
  initialSaved = false,
}: {
  jobId: string;
  jobStatus: string;
  initialSaved?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(initialSaved);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savePending, setSavePending] = useState(false);

  async function submit() {
    setState("submitting");
    setError(null);
    const res = await fetch(`/api/jobs/${jobId}/apply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ coverMessage: message }),
    });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401) {
        setError("Please log in as a job seeker to apply.");
      } else {
        setError(data.error ?? "Couldn't submit your application.");
      }
      setState("error");
      return;
    }
    setState("done");
  }

  async function toggleSave() {
    setSaveError(null);
    setSavePending(true);
    const nextSaved = !saved;
    const method = saved ? "DELETE" : "POST";
    try {
      const res = await fetch(`/api/jobs/${jobId}/save`, { method });
      if (!res.ok) {
        // Don't flip the heart on a failed request — most commonly a
        // 401 because the session expired, which previously left the UI
        // showing "Saved" for something that was never actually saved.
        setSaveError(
          res.status === 401 ? "Please log in to save jobs." : "Couldn't update saved jobs."
        );
        return;
      }
      setSaved(nextSaved);
    } catch {
      setSaveError("Couldn't reach the server. Please try again.");
    } finally {
      setSavePending(false);
    }
  }

  if (state === "done") {
    return (
      <div
        className="rounded-2xl border p-5 text-center"
        style={{ borderColor: "var(--line)", background: "white" }}
      >
        <p className="font-medium" style={{ color: "var(--signal)" }}>
          Application submitted
        </p>
        <p className="text-sm text-neutral-600 mt-1">
          Track its status any time from your Applications page.
        </p>
      </div>
    );
  }

  return (
    <div
      className="sticky bottom-16 md:bottom-4 rounded-2xl border p-4 bg-white shadow-lg"
      style={{ borderColor: "var(--line)" }}
    >
      {!open ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-3">
            <button
              disabled={jobStatus !== "active"}
              onClick={() => setOpen(true)}
              className="flex-1 py-3 rounded-full text-white font-medium disabled:opacity-50"
              style={{ background: "var(--signal)" }}
            >
              Apply now
            </button>
            <button
              onClick={toggleSave}
              disabled={savePending}
              className="px-4 py-3 rounded-full border font-medium disabled:opacity-60"
              style={{ borderColor: "var(--line)" }}
            >
              {saved ? "♥ Saved" : "♡ Save"}
            </button>
          </div>
          {saveError && <p className="text-sm text-red-600 text-center">{saveError}</p>}
        </div>
      ) : (
        <div className="space-y-3">
          <label className="block">
            <span className="block text-sm font-medium mb-1.5">
              Cover message (optional)
            </span>
            <textarea
              className="input"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="A short note to the employer…"
            />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              onClick={submit}
              disabled={state === "submitting"}
              className="flex-1 py-3 rounded-full text-white font-medium disabled:opacity-60"
              style={{ background: "var(--signal)" }}
            >
              {state === "submitting" ? "Submitting…" : "Submit application"}
            </button>
            <button
              onClick={() => setOpen(false)}
              className="px-4 py-3 rounded-full border"
              style={{ borderColor: "var(--line)" }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
