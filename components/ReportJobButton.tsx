"use client";

import { useState } from "react";

const REASONS: { value: string; label: string }[] = [
  { value: "scam", label: "Scam or asks for money" },
  { value: "fake", label: "Fake listing / business doesn't exist" },
  { value: "misleading", label: "Misleading description or pay" },
  { value: "expired", label: "Position already filled / expired" },
  { value: "spam", label: "Spam or irrelevant" },
  { value: "other", label: "Other" },
];

export default function ReportJobButton({ jobId }: { jobId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("scam");
  const [details, setDetails] = useState("");
  const [state, setState] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setState("submitting");
    setError(null);
    try {
      const res = await fetch(`/api/jobs/${jobId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, details: details || undefined }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 401) {
          setError("Please log in to report a listing.");
        } else {
          setError(data?.error ?? "Couldn't submit your report.");
        }
        setState("error");
        return;
      }
      setState("done");
    } catch {
      setError("Couldn't reach the server. Please try again.");
      setState("error");
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-sm text-neutral-500 underline underline-offset-2 hover:text-neutral-700"
      >
        Report this listing
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 px-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full sm:max-w-sm rounded-2xl bg-[var(--paper)] p-5 mb-0 sm:mb-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {state === "done" ? (
              <>
                <h2 className="text-lg font-semibold mb-2">Report submitted</h2>
                <p className="text-sm text-neutral-600 mb-4">
                  Thanks — our team will take a look. We won&apos;t share your identity with the
                  employer.
                </p>
                <button
                  onClick={() => setOpen(false)}
                  className="w-full py-2.5 rounded-xl text-white font-medium"
                  style={{ background: "var(--signal)" }}
                >
                  Close
                </button>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold mb-3">Report this listing</h2>

                <div className="space-y-1.5 mb-3">
                  {REASONS.map((r) => (
                    <label key={r.value} className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="reason"
                        value={r.value}
                        checked={reason === r.value}
                        onChange={() => setReason(r.value)}
                      />
                      {r.label}
                    </label>
                  ))}
                </div>

                <label className="block mb-3">
                  <span className="block text-sm font-medium mb-1">
                    Additional details (optional)
                  </span>
                  <textarea
                    className="input"
                    rows={3}
                    maxLength={500}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                  />
                </label>

                {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

                <div className="flex gap-2">
                  <button
                    onClick={() => setOpen(false)}
                    className="flex-1 py-2.5 rounded-xl border text-sm font-medium"
                    style={{ borderColor: "var(--line)" }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submit}
                    disabled={state === "submitting"}
                    className="flex-1 py-2.5 rounded-xl text-white text-sm font-medium disabled:opacity-60"
                    style={{ background: "var(--signal)" }}
                  >
                    {state === "submitting" ? "Submitting…" : "Submit report"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
