"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/lib/SessionProvider";

const COPY: Record<string, { title: string; body: string }> = {
  success: {
    title: "Email verified",
    body: "Your email address is confirmed. You're all set.",
  },
  already: {
    title: "Already verified",
    body: "This email was already verified — nothing else to do here.",
  },
  expired: {
    title: "Link expired",
    body: "That verification link expired. Request a new one below.",
  },
  invalid: {
    title: "Invalid link",
    body: "That verification link isn't valid. Request a new one below.",
  },
};

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const status = searchParams.get("status") ?? "invalid";
  const copy = COPY[status] ?? COPY.invalid;
  const { user } = useSession();
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const needsResend = status === "expired" || status === "invalid";

  async function resend() {
    setResendState("sending");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/verify/resend", { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(data?.error ?? "Couldn't send the email. Try again.");
        setResendState("error");
        return;
      }
      setResendState("sent");
    } catch {
      setErrorMsg("Couldn't reach the server. Please try again.");
      setResendState("error");
    }
  }

  return (
    <div className="max-w-md mx-auto px-6 py-16 text-center">
      <h1 className="text-2xl font-semibold mb-2">{copy.title}</h1>
      <p className="text-neutral-600 mb-8">{copy.body}</p>

      {needsResend && (
        <div className="mb-8">
          {!user ? (
            <p className="text-sm text-neutral-600">
              <Link href="/login" className="underline font-medium">
                Sign in
              </Link>{" "}
              first, then you can request a new link from the banner at the top of the page.
            </p>
          ) : resendState === "sent" ? (
            <p className="text-sm">Verification email sent — check your inbox.</p>
          ) : (
            <button
              onClick={resend}
              disabled={resendState === "sending"}
              className="px-5 py-2.5 rounded-xl font-medium text-white disabled:opacity-50"
              style={{ background: "var(--signal)" }}
            >
              {resendState === "sending" ? "Sending…" : "Send new verification email"}
            </button>
          )}
          {resendState === "error" && errorMsg && (
            <p className="text-sm text-red-700 mt-2">{errorMsg}</p>
          )}
        </div>
      )}

      <Link href="/" className="text-sm underline underline-offset-2">
        Back to home
      </Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailInner />
    </Suspense>
  );
}
