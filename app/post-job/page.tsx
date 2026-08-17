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

export default function PostJobPage() {
  const router = useRouter();
  const geo = useGeolocation();
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    categoryId: "",
    salaryMin: "",
    salaryMax: "",
    jobType: "full-time" as (typeof JOB_TYPES)[number],
    contactPhone: "",
    address: "",
    city: BD_CITIES[0] as string,
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const hasLocation = geo.status === "success" && geo.lat !== null;

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories ?? []))
      .catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!hasLocation) {
      setError("Set your job's location before publishing.");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: form.title,
        description: form.description,
        categoryId: form.categoryId || undefined,
        salaryMin: form.salaryMin ? Number(form.salaryMin) : undefined,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : undefined,
        jobType: form.jobType,
        contactPhone: form.contactPhone,
        address: form.address,
        city: form.city,
        lat: geo.lat,
        lng: geo.lng,
      }),
    });
    setLoading(false);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Couldn't publish this job.");
      return;
    }
    router.push(`/jobs/${data.job.id}`);
  }

  return (
    <div className="max-w-xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold mb-1">Post a job</h1>
      <p className="text-neutral-600 mb-6">
        Your job will be visible to people searching near this location.
      </p>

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
          <span className="block text-sm font-medium mb-1.5">Contact phone</span>
          <input
            placeholder="01XXXXXXXXX"
            className="input"
            value={form.contactPhone}
            onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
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
          {hasLocation ? (
            <p className="text-sm mb-2" style={{ color: "var(--signal)" }}>
              ✓ Location set — {geo.lat!.toFixed(5)}, {geo.lng!.toFixed(5)}
            </p>
          ) : (
            <p className="text-sm text-neutral-600 mb-2">
              A job must have a location before it can be published.
            </p>
          )}
          <button
            type="button"
            onClick={geo.request}
            className="px-4 py-2 rounded-full border text-sm font-medium"
            style={{ borderColor: "var(--line)" }}
          >
            📍 {hasLocation ? "Update to current business location" : "Use current business location"}
          </button>
          {geo.status === "denied" && (
            <p className="text-sm text-red-600 mt-2">
              Location access was denied — enable it in your browser settings to publish.
            </p>
          )}
          {(geo.status === "insecure" || geo.status === "unavailable" || geo.status === "unsupported") &&
            geo.error && <p className="text-sm text-red-600 mt-2">{geo.error}</p>}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          disabled={loading}
          className="w-full py-3 rounded-full text-white font-medium disabled:opacity-60"
          style={{ background: "var(--signal)" }}
        >
          {loading ? "Publishing…" : "Publish job"}
        </button>
      </form>
    </div>
  );
}
