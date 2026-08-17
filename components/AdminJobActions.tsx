"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminJobActions({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState<"restore" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(action: "restore" | "remove") {
    setPending(action);
    setError(null);
    try {
      const res = await fetch(`/api/admin/jobs/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Couldn't update this listing.");
        return;
      }
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1 shrink-0">
      <div className="flex gap-1.5">
        <button
          onClick={() => act("restore")}
          disabled={pending !== null}
          className="px-3 py-1.5 rounded-full border text-xs font-medium disabled:opacity-60"
          style={{ borderColor: "var(--line)" }}
        >
          {pending === "restore" ? "…" : "Restore"}
        </button>
        <button
          onClick={() => act("remove")}
          disabled={pending !== null}
          className="px-3 py-1.5 rounded-full text-xs font-medium text-white disabled:opacity-60"
          style={{ background: "#dc2626" }}
        >
          {pending === "remove" ? "…" : "Remove"}
        </button>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
