"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "@/lib/SessionProvider";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useSession();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Passwords don't match");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong. Try again.");
        return;
      }
      setDone(true);
      // The reset endpoint clears this browser's session cookie, so
      // refresh the shared session state before sending them to log in
      // with the new password.
      await refresh();
      setTimeout(() => router.push("/login"), 2000);
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="max-w-md mx-auto px-6 py-14 text-center">
        <h1 className="text-2xl font-semibold mb-2">Invalid link</h1>
        <p className="text-neutral-600 mb-6">
          This reset link is missing its token. Request a new one.
        </p>
        <Link href="/forgot-password" className="font-medium underline">
          Request a new link
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="max-w-md mx-auto px-6 py-14 text-center">
        <h1 className="text-2xl font-semibold mb-2">Password updated</h1>
        <p className="text-neutral-600">Taking you to login…</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-6 py-14">
      <h1 className="text-2xl font-semibold mb-1">Choose a new password</h1>
      <p className="text-neutral-600 mb-6">Make it at least 8 characters.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="block text-sm font-medium mb-1.5">New password</span>
          <input
            required
            type="password"
            minLength={8}
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Confirm new password</span>
          <input
            required
            type="password"
            minLength={8}
            className="input"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          disabled={loading}
          className="w-full py-3 rounded-full text-white font-medium disabled:opacity-60"
          style={{ background: "var(--signal)" }}
        >
          {loading ? "Saving…" : "Reset password"}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
