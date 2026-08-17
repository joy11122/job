"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import EmployerPhoneVerification from "@/components/EmployerPhoneVerification";
import FileUploadField from "@/components/FileUploadField";
import CvBuilderForm from "@/components/CvBuilderForm";

interface UserInfo {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "seeker" | "employer" | "admin";
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => {
        if (r.status === 401) {
          router.push("/login");
          throw new Error("unauthenticated");
        }
        return r.json();
      })
      .then((d) => {
        setUser(d.user);
        setProfile(d.profile ?? {});
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  async function save() {
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    setSaving(false);
    if (res.ok) setSaved(true);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (loading) return <div className="max-w-xl mx-auto px-6 py-8">Loading…</div>;
  if (!user) return null;

  return (
    <div className="max-w-xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold mb-1">Your profile</h1>
      <p className="text-neutral-600 mb-6">
        {user.name} · {user.email}
        {user.phone ? ` · ${user.phone}` : ""}
      </p>

      {user.role === "seeker" ? (
        <div className="space-y-4">
          <FileUploadField
            type="photo"
            label="Profile photo"
            accept="image/jpeg,image/png,image/webp"
            currentUrl={(profile.photo_url as string) ?? null}
            onUploaded={(url) => setProfile({ ...profile, photo_url: url })}
          />
          <FileUploadField
            type="cv"
            label="CV / resume"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            currentUrl={(profile.cv_url as string) ?? null}
            onUploaded={(url) => setProfile({ ...profile, cv_url: url })}
          />
          <CvBuilderForm />
          <Field label="Bio" value={String(profile.bio ?? "")} onChange={(v) => setProfile({ ...profile, bio: v })} textarea />
          <Field label="Skills (comma separated)" value={String(profile.skills ?? "")} onChange={(v) => setProfile({ ...profile, skills: v })} />
          <Field label="Experience" value={String(profile.experience ?? "")} onChange={(v) => setProfile({ ...profile, experience: v })} />
          <Field label="Expected salary (৳/month)" value={String(profile.expected_salary ?? "")} onChange={(v) => setProfile({ ...profile, expected_salary: v ? Number(v) : null })} type="number" />
        </div>
      ) : (
        <div className="space-y-4">
          <EmployerPhoneVerification
            verified={Boolean(profile.verified)}
            initialPhone={(profile.phone as string) ?? null}
            onVerified={(phone) => setProfile({ ...profile, verified: true, phone })}
          />
          <FileUploadField
            type="logo"
            label="Business logo"
            accept="image/jpeg,image/png,image/webp"
            currentUrl={(profile.logo_url as string) ?? null}
            onUploaded={(url) => setProfile({ ...profile, logo_url: url })}
          />
          <Field label="Business name" value={String(profile.business_name ?? "")} onChange={(v) => setProfile({ ...profile, business_name: v })} />
          <Field label="Description" value={String(profile.description ?? "")} onChange={(v) => setProfile({ ...profile, description: v })} textarea />
          <Field label="Industry" value={String(profile.industry ?? "")} onChange={(v) => setProfile({ ...profile, industry: v })} />
          <Field label="Website" value={String(profile.website ?? "")} onChange={(v) => setProfile({ ...profile, website: v })} />
        </div>
      )}

      <div className="flex items-center gap-3 mt-6">
        <button
          onClick={save}
          disabled={saving}
          className="px-6 py-3 rounded-full text-white font-medium disabled:opacity-60"
          style={{ background: "var(--signal)" }}
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
        {saved && <span className="text-sm" style={{ color: "var(--signal)" }}>Saved</span>}
      </div>

      <button onClick={logout} className="mt-8 text-sm text-neutral-500 underline">
        Log out
      </button>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  textarea,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  textarea?: boolean;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium mb-1.5">{label}</span>
      {textarea ? (
        <textarea className="input" rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className="input" type={type} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}
