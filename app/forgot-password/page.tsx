"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong. Try again.");
        return;
      }
      // Same message shown whether or not the account exists — the API
      // response is deliberately generic, so the UI just passes it through.
      setMessage(data?.message ?? "If an account exists for that email, we've sent a link.");
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-6 py-14">
      <h1 className="text-2xl font-semibold mb-1">Reset your password</h1>
      <p className="text-neutral-600 mb-6">
        Enter your account email and we&apos;ll send you a link to set a new password.
      </p>

      {message ? (
        <div className="rounded-xl border p-4 text-sm" style={{ borderColor: "var(--line)" }}>
          {message}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="block text-sm font-medium mb-1.5">Email</span>
            <input
              required
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            disabled={loading}
            className="w-full py-3 rounded-full text-white font-medium disabled:opacity-60"
            style={{ background: "var(--signal)" }}
          >
            {loading ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}

      <p className="mt-6 text-sm text-neutral-600">
        <Link href="/login" className="font-medium underline">
          Back to login
        </Link>
      </p>
    </div>
  );
}
