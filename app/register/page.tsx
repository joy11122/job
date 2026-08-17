"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/lib/SessionProvider";
import OAuthButtons from "@/components/OAuthButtons";

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useSession();
  const [role, setRole] = useState<"seeker" | "employer">("seeker");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, role }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "Something went wrong. Try again.");
        return;
      }
      await refresh();
      router.push(role === "seeker" ? "/nearby" : "/post-job");
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-6 py-14">
      <h1 className="text-2xl font-semibold mb-1">Create your account</h1>
      <p className="text-neutral-600 mb-6">Join Near Me in under a minute.</p>

      <OAuthButtons />

      <p className="text-sm font-medium mb-2">I&apos;m signing up as a…</p>
      <div className="flex gap-2 mb-6" role="radiogroup" aria-label="Account type">
        {(["seeker", "employer"] as const).map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={role === r}
            onClick={() => setRole(r)}
            className="flex-1 px-4 py-3 rounded-xl border text-sm font-medium"
            style={
              role === r
                ? { background: "var(--signal)", color: "white", borderColor: "var(--signal)" }
                : { borderColor: "var(--line)" }
            }
          >
            {r === "seeker" ? "Job Seeker" : "Employer"}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Full name">
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="input"
          />
        </Field>
        <Field label="Email">
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="input"
          />
        </Field>
        <Field label="Phone (Bangladesh)">
          <input
            placeholder="01XXXXXXXXX"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="input"
          />
        </Field>
        <Field label="Password">
          <input
            required
            type="password"
            minLength={8}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="input"
          />
        </Field>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <p className="text-xs text-neutral-500">
          By creating an account, you agree to our{" "}
          <Link href="/terms" className="underline">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>

        <button
          disabled={loading}
          className="w-full py-3 rounded-full text-white font-medium disabled:opacity-60"
          style={{ background: "var(--signal)" }}
        >
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-sm text-neutral-600">
        Already have an account?{" "}
        <Link href="/login" className="font-medium underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      {children}
    </label>
  );
}
