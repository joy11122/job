"use client";

import { useEffect, useState } from "react";

interface EducationEntry {
  school: string;
  degree: string;
  start: string;
  end: string;
}

interface ExperienceEntry {
  company: string;
  title: string;
  start: string;
  end: string;
  description: string;
}

interface CvData {
  full_name: string;
  email: string;
  phone: string;
  summary: string;
  skills: string;
  education: EducationEntry[];
  experience: ExperienceEntry[];
}

const EMPTY_EDUCATION: EducationEntry = { school: "", degree: "", start: "", end: "" };
const EMPTY_EXPERIENCE: ExperienceEntry = { company: "", title: "", start: "", end: "", description: "" };
const EMPTY_CV: CvData = {
  full_name: "",
  email: "",
  phone: "",
  summary: "",
  skills: "",
  education: [],
  experience: [],
};

export default function CvBuilderForm() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [data, setData] = useState<CvData>(EMPTY_CV);
  const [cvUrl, setCvUrl] = useState<string | null>(null);
  const [cvDocxUrl, setCvDocxUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || loaded) return;
    fetch("/api/cv/builder")
      .then((r) => r.json())
      .then((d) => {
        if (d.cv_data) setData({ ...EMPTY_CV, ...d.cv_data });
        setCvUrl(d.cv_url ?? null);
        setCvDocxUrl(d.cv_docx_url ?? null);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [open, loaded]);

  async function generate() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/cv/builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok) {
        setError(d?.error ?? "Couldn't generate your CV. Try again.");
        return;
      }
      setCvUrl(d.cv_url);
      setCvDocxUrl(d.cv_docx_url);
    } catch {
      setError("Couldn't reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function updateEducation(i: number, patch: Partial<EducationEntry>) {
    setData((d) => ({
      ...d,
      education: d.education.map((e, idx) => (idx === i ? { ...e, ...patch } : e)),
    }));
  }
  function updateExperience(i: number, patch: Partial<ExperienceEntry>) {
    setData((d) => ({
      ...d,
      experience: d.experience.map((e, idx) => (idx === i ? { ...e, ...patch } : e)),
    }));
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm underline"
        style={{ color: "var(--signal)" }}
      >
        Or build a CV from scratch
      </button>
    );
  }

  return (
    <div className="border rounded-2xl p-4 space-y-4" style={{ borderColor: "var(--line)" }}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">CV builder</span>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-neutral-500 underline">
          Close
        </button>
      </div>

      {(cvUrl || cvDocxUrl) && (
        <div className="flex flex-wrap gap-3 text-sm">
          {cvUrl && (
            // Supabase Storage's own `?download` param forces a real download
            // with Content-Disposition: attachment — the plain HTML `download`
            // attribute only works for same-origin links, and this URL points
            // at *.supabase.co, so it wouldn't do anything on its own.
            <a
              href={`${cvUrl}${cvUrl.includes("?") ? "&" : "?"}download=cv.pdf`}
              className="underline"
              style={{ color: "var(--signal)" }}
            >
              Download PDF
            </a>
          )}
          {cvDocxUrl && (
            <a
              href={`${cvDocxUrl}${cvDocxUrl.includes("?") ? "&" : "?"}download=cv.docx`}
              className="underline"
              style={{ color: "var(--signal)" }}
            >
              Download Word (.docx)
            </a>
          )}
        </div>
      )}

      <Input label="Full name" value={data.full_name} onChange={(v) => setData({ ...data, full_name: v })} />
      <Input label="Email" value={data.email} onChange={(v) => setData({ ...data, email: v })} />
      <Input label="Phone" value={data.phone} onChange={(v) => setData({ ...data, phone: v })} />
      <Textarea label="Summary" value={data.summary} onChange={(v) => setData({ ...data, summary: v })} />
      <Input label="Skills (comma separated)" value={data.skills} onChange={(v) => setData({ ...data, skills: v })} />

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Experience</span>
          <button
            type="button"
            className="text-xs underline"
            onClick={() => setData({ ...data, experience: [...data.experience, { ...EMPTY_EXPERIENCE }] })}
          >
            + Add
          </button>
        </div>
        <div className="space-y-3">
          {data.experience.map((exp, i) => (
            <div key={i} className="border rounded-xl p-3 space-y-2" style={{ borderColor: "var(--line)" }}>
              <div className="grid grid-cols-2 gap-2">
                <Input label="Title" value={exp.title} onChange={(v) => updateExperience(i, { title: v })} />
                <Input label="Company" value={exp.company} onChange={(v) => updateExperience(i, { company: v })} />
                <Input label="Start" value={exp.start} onChange={(v) => updateExperience(i, { start: v })} />
                <Input label="End" value={exp.end} onChange={(v) => updateExperience(i, { end: v })} />
              </div>
              <Textarea label="Description" value={exp.description} onChange={(v) => updateExperience(i, { description: v })} />
              <button
                type="button"
                className="text-xs text-red-600 underline"
                onClick={() => setData({ ...data, experience: data.experience.filter((_, idx) => idx !== i) })}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Education</span>
          <button
            type="button"
            className="text-xs underline"
            onClick={() => setData({ ...data, education: [...data.education, { ...EMPTY_EDUCATION }] })}
          >
            + Add
          </button>
        </div>
        <div className="space-y-3">
          {data.education.map((ed, i) => (
            <div key={i} className="border rounded-xl p-3 space-y-2" style={{ borderColor: "var(--line)" }}>
              <div className="grid grid-cols-2 gap-2">
                <Input label="Degree" value={ed.degree} onChange={(v) => updateEducation(i, { degree: v })} />
                <Input label="School" value={ed.school} onChange={(v) => updateEducation(i, { school: v })} />
                <Input label="Start" value={ed.start} onChange={(v) => updateEducation(i, { start: v })} />
                <Input label="End" value={ed.end} onChange={(v) => updateEducation(i, { end: v })} />
              </div>
              <button
                type="button"
                className="text-xs text-red-600 underline"
                onClick={() => setData({ ...data, education: data.education.filter((_, idx) => idx !== i) })}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      <button
        type="button"
        onClick={generate}
        disabled={saving || !data.full_name.trim()}
        className="px-5 py-2.5 rounded-full text-white text-sm font-medium disabled:opacity-60"
        style={{ background: "var(--signal)" }}
      >
        {saving ? "Generating…" : cvUrl ? "Regenerate CV" : "Generate CV"}
      </button>
    </div>
  );
}

function Input({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium mb-1">{label}</span>
      <input className="input" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium mb-1">{label}</span>
      <textarea className="input" rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
