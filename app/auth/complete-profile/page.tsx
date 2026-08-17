"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/SessionProvider";

interface PendingProfile {
  name: string;
  email: string;
  avatarUrl: string | null;
}

export default function CompleteProfilePage() {
  const router = useRouter();
  const { refresh } = useSession();
  const [profile, setProfile] = useState<PendingProfile | null | undefined>(undefined);
  const [role, setRole] = useState<"seeker" | "employer">("seeker");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/oauth/pending")
      .then((r) => r.json())
      .then((d) => setProfile(d.profile ?? null))
      .catch(() => setProfile(null));
  }, []);

  async function finish() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/oauth/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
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

  if (profile === undefined) {
    return <div className="max-w-md mx-auto px-6 py-14 text-neutral-500">Loading…</div>;
  }

  if (profile === null) {
    return (
      <div className="max-w-md mx-auto px-6 py-14">
        <h1 className="text-2xl font-semibold mb-2">This link has expired</h1>
        <p className="text-neutral-600 mb-6">
          Please start over and log in with Google or Facebook again.
        </p>
        <button
          onClick={() => router.push("/login")}
          className="px-6 py-3 rounded-full text-white font-medium"
          style={{ background: "var(--signal)" }}
        >
          Back to log in
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-6 py-14">
      <h1 className="text-2xl font-semibold mb-1">One more step</h1>
      <p className="text-neutral-600 mb-6">
        Welcome, {profile.name.split(" ")[0]}. What brings you to Near Me?
      </p>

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

      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

      <button
        disabled={loading}
        onClick={finish}
        className="w-full py-3 rounded-full text-white font-medium disabled:opacity-60"
        style={{ background: "var(--signal)" }}
      >
        {loading ? "Setting up your account…" : "Continue"}
      </button>
    </div>
  );
}
