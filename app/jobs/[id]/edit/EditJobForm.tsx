"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useGeolocation } from "@/lib/useGeolocation";
import { BD_CITIES } from "@/lib/constants";

const JOB_TYPES = ["full-time", "part-time", "internship", "freelance"] as const;

interface Category {
  id: string;
  name: string;
}

interface JobFormData {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  responsibilities: string;
  requirements: string;
  salaryMin: number | "";
  salaryMax: number | "";
  jobType: (typeof JOB_TYPES)[number];
  workingHours: string;
  contactPhone: string;
  contactEmail: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
}

export default function EditJobForm({ job }: { job: JobFormData }) {
  const router = useRouter();
  const geo = useGeolocation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({
    title: job.title,
    description: job.description,
    categoryId: job.categoryId,
    responsibilities: job.responsibilities,
    requirements: job.requirements,
    salaryMin: String(job.salaryMin ?? ""),
    salaryMax: String(job.salaryMax ?? ""),
    jobType: job.jobType,
    workingHours: job.workingHours,
    contactPhone: job.contactPhone,
    contactEmail: job.contactEmail,
    address: job.address,
    city: BD_CITIES.includes(job.city as (typeof BD_CITIES)[number])
      ? job.city
      : (BD_CITIES[0] as string),
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories ?? []))
      .catch(() => {});
  }, []);

  // Location only changes if they explicitly request an update — editing a
  // job shouldn't silently move it just because the browser has a GPS fix
  // cached from something else.
  const lat = geo.status === "success" && geo.lat !== null ? geo.lat : job.lat;
  const lng = geo.status === "success" && geo.lng !== null ? geo.lng : job.lng;
  const locationUpdated = geo.status === "success" && geo.lat !== null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch(`/api/jobs/${job.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        description: form.description,
        categoryId: form.categoryId,
        responsibilities: form.responsibilities,
        requirements: form.requirements,
        salaryMin: form.salaryMin ? Number(form.salaryMin) : null,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : null,
        jobType: form.jobType,
        workingHours: form.workingHours,
        contactPhone: form.contactPhone,
        contactEmail: form.contactEmail,
        address: form.address,
        city: form.city,
        lat,
        lng,
      }),
    });
    setLoading(false);
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setError(data?.error ?? "Couldn't save these changes.");
      return;
    }
    router.push(`/jobs/${job.id}`);
  }

  return (
    <div className="max-w-xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold mb-1">Edit job</h1>
      <p className="text-neutral-600 mb-6">Changes are visible to applicants right away.</p>

      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Job title</span>
          <input
            required
            className="input"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </label>

        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Description</span>
          <textarea
            required
            rows={4}
            className="input"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>

        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Responsibilities</span>
          <textarea
            rows={3}
            className="input"
            value={form.responsibilities}
            onChange={(e) => setForm({ ...form, responsibilities: e.target.value })}
          />
        </label>

        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Requirements</span>
          <textarea
            rows={3}
            className="input"
            value={form.requirements}
            onChange={(e) => setForm({ ...form, requirements: e.target.value })}
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-sm font-medium mb-1.5">Salary min (৳)</span>
            <input
              type="number"
              className="input"
              value={form.salaryMin}
              onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="block text-sm font-medium mb-1.5">Salary max (৳)</span>
            <input
              type="number"
              className="input"
              value={form.salaryMax}
              onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
            />
          </label>
        </div>

        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Job type</span>
          <select
            className="input"
            value={form.jobType}
            onChange={(e) => setForm({ ...form, jobType: e.target.value as typeof form.jobType })}
          >
            {JOB_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Category</span>
          <select
            className="input"
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
          >
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <span className="block text-xs text-neutral-500 mt-1">
            Helps candidates filter search results — optional, but recommended.
          </span>
        </label>

        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Working hours</span>
          <input
            className="input"
            value={form.workingHours}
            onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
          />
        </label>

        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Contact phone</span>
          <input
            placeholder="01XXXXXXXXX"
            className="input"
            value={form.contactPhone}
            onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
          />
        </label>

        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Contact email</span>
          <input
            type="email"
            className="input"
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
          />
        </label>

        <label className="block">
          <span className="block text-sm font-medium mb-1.5">City</span>
          <select
            className="input"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          >
            {BD_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-sm font-medium mb-1.5">Address (shown to applicants)</span>
          <input
            className="input"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </label>

        <div
          className="rounded-2xl border p-4"
          style={{ borderColor: "var(--line)", background: "white" }}
        >
          <p className="text-sm font-medium mb-2">Job location</p>
          <p className="text-sm mb-2" style={{ color: locationUpdated ? "var(--signal)" : undefined }}>
            {locationUpdated ? "✓ Updated to " : "Current: "}
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </p>
          <button
            type="button"
            onClick={geo.request}
            className="px-4 py-2 rounded-full border text-sm font-medium"
            style={{ borderColor: "var(--line)" }}
          >
            📍 Update to current business location
          </button>
          {geo.status === "denied" && (
            <p className="text-sm text-red-600 mt-2">
              Location access was denied — enable it in your browser settings to update it.
            </p>
          )}
          {(geo.status === "insecure" || geo.status === "unavailable" || geo.status === "unsupported") &&
            geo.error && <p className="text-sm text-red-600 mt-2">{geo.error}</p>}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-2">
          <button
            disabled={loading}
            className="flex-1 py-3 rounded-full text-white font-medium disabled:opacity-60"
            style={{ background: "var(--signal)" }}
          >
            {loading ? "Saving…" : "Save changes"}
          </button>
          <button
            type="button"
            onClick={() => router.push(`/jobs/${job.id}`)}
            className="px-5 py-3 rounded-full border font-medium"
            style={{ borderColor: "var(--line)" }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
