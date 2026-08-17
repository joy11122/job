"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/lib/SessionProvider";
import OAuthButtons from "@/components/OAuthButtons";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_failed: "That login attempt didn't go through. Please try again.",
  account_disabled: "This account has been disabled. Contact support.",
  google_not_configured: "Google login isn't set up yet.",
  facebook_not_configured: "Facebook login isn't set up yet.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useSession();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState<string | null>(() => {
    const code = searchParams.get("error");
    return code ? OAUTH_ERROR_MESSAGES[code] ?? "Something went wrong. Try again." : null;
  });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong. Try again.");
        return;
      }
      await refresh();
      router.push("/nearby");
      router.refresh();
    } catch {
      // Network failure, or the server returned something that wasn't
      // JSON (e.g. a 500 error page) — surface it instead of failing
      // silently.
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-6 py-14">
      <h1 className="text-2xl font-semibold mb-1">Welcome back</h1>
      <p className="text-neutral-600 mb-6">Log in to Near Me.</p>

      <OAuthButtons />

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Email</span>
          <input
            required
            type="email"
            className="input"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Password</span>
          <input
            required
            type="password"
            className="input"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <Link
            href="/forgot-password"
            className="block mt-1.5 text-sm text-neutral-600 hover:underline"
          >
            Forgot password?
          </Link>
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          disabled={loading}
          className="w-full py-3 rounded-full text-white font-medium disabled:opacity-60"
          style={{ background: "var(--signal)" }}
        >
          {loading ? "Logging in…" : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-sm text-neutral-600">
        New to Near Me?{" "}
        <Link href="/register" className="font-medium underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
