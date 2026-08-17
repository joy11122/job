"use client";

import { useState } from "react";
import { useSession } from "@/lib/SessionProvider";

export default function VerifyEmailBanner() {
  const { user, loading } = useSession();
  const [dismissed, setDismissed] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (loading || !user || user.emailVerified || dismissed) return null;

  async function resend() {
    setStatus("sending");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/verify/resend", { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(data?.error ?? "Couldn't send the email. Try again.");
        setStatus("error");
        return;
      }
      setStatus("sent");
    } catch {
      setErrorMsg("Couldn't reach the server. Please try again.");
      setStatus("error");
    }
  }

  return (
    <div
      className="border-b px-4 py-2.5 text-sm flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center"
      style={{ background: "#FBF1DD", borderColor: "var(--line)", color: "var(--ink)" }}
    >
      <span>
        {status === "sent"
          ? "Verification email sent — check your inbox."
          : "Please verify your email address to unlock applying and posting jobs."}
      </span>
      {status !== "sent" && (
        <button
          onClick={resend}
          disabled={status === "sending"}
          className="font-semibold underline underline-offset-2 disabled:opacity-50"
        >
          {status === "sending" ? "Sending…" : "Resend email"}
        </button>
      )}
      {status === "error" && errorMsg && <span className="text-red-700">{errorMsg}</span>}
      <button
        onClick={() => setDismissed(true)}
        aria-label="Dismiss"
        className="ml-1 opacity-60 hover:opacity-100"
      >
        ✕
      </button>
    </div>
  );
}
