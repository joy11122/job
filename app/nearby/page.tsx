"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import RadiusSelector from "@/components/RadiusSelector";
import JobCard, { JobCardData } from "@/components/JobCard";
import JobsMap from "@/components/JobsMap";
import { useGeolocation } from "@/lib/useGeolocation";

interface NearbyResponse {
  count: number;
  radiusMeters: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  jobs: (JobCardData & { distanceMeters: number; lat: number; lng: number })[];
}

interface Category {
  id: string;
  name: string;
}

const PAGE_SIZE = 20;
const JOB_TYPES = [
  { value: "full-time", label: "Full-time" },
  { value: "part-time", label: "Part-time" },
  { value: "internship", label: "Internship" },
  { value: "freelance", label: "Freelance" },
] as const;

export default function NearbyPage() {
  const geo = useGeolocation();
  const [radius, setRadius] = useState(100);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"nearest" | "newest" | "salary_asc" | "salary_desc">("nearest");
  const [jobType, setJobType] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<NearbyResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories ?? []))
      .catch(() => {});
  }, []);

  // requestId lets an in-flight fetch tell whether it's still the most
  // recent one before writing to state, so a slow older response can't
  // clobber a newer one (e.g. radius changed twice in quick succession).
  const requestId = useRef(0);

  const runSearch = useCallback(
    (lat: number, lng: number) => {
      const id = ++requestId.current;
      setLoading(true);
      const params = new URLSearchParams({
        lat: String(lat),
        lng: String(lng),
        radius: String(radius),
        sort,
        page: "1",
        pageSize: String(PAGE_SIZE),
      });
      if (query) params.set("q", query);
      if (jobType) params.set("jobType", jobType);
      if (categoryId) params.set("categoryId", categoryId);
      fetch(`/api/jobs/nearby?${params.toString()}`)
        .then((r) => r.json())
        .then((d) => {
          if (id === requestId.current) setData(d);
        })
        .finally(() => {
          if (id === requestId.current) setLoading(false);
        });
    },
    [radius, sort, query, jobType, categoryId]
  );

  function loadMore() {
    if (geo.lat === null || geo.lng === null || !data) return;
    const nextPage = data.page + 1;
    setLoadingMore(true);
    const params = new URLSearchParams({
      lat: String(geo.lat),
      lng: String(geo.lng),
      radius: String(radius),
      sort,
      page: String(nextPage),
      pageSize: String(PAGE_SIZE),
    });
    if (query) params.set("q", query);
    if (jobType) params.set("jobType", jobType);
    if (categoryId) params.set("categoryId", categoryId);
    fetch(`/api/jobs/nearby?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setData((prev) =>
          prev ? { ...d, jobs: [...prev.jobs, ...d.jobs] } : d
        );
      })
      .finally(() => setLoadingMore(false));
  }

  useEffect(() => {
    if (geo.status !== "success" || geo.lat === null || geo.lng === null) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: fetch-on-dependency-change with a request-id guard against stale responses (the documented React pattern for syncing with an external data source)
    runSearch(geo.lat, geo.lng);
  }, [geo.status, geo.lat, geo.lng, runSearch]);

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center gap-2 mb-1">
        <span style={{ color: "var(--signal)" }}>📍</span>
        <h1 className="text-2xl font-semibold">Near Me</h1>
      </div>

      {geo.status === "idle" || geo.status === "locating" ? (
        <LocationPrompt geo={geo} />
      ) : geo.status === "denied" ? (
        <EmptyState
          title="Location access is needed to find jobs near you."
          action={{ label: "Enable location", onClick: geo.request }}
        />
      ) : geo.status === "unsupported" ? (
        <EmptyState title="This browser doesn't support location. Try searching manually instead." />
      ) : geo.status === "insecure" ? (
        <EmptyState
          title="Location needs a secure (HTTPS) connection."
          subtitle={geo.error ?? undefined}
        />
      ) : (
        <>
          <p className="text-sm text-neutral-600 mb-4">
            Using your current location
            {geo.accuracy ? ` · accurate to ~${Math.round(geo.accuracy)} m` : ""}
            {" · "}
            <button onClick={geo.request} className="underline">
              update
            </button>
          </p>

          <input
            className="input mb-4"
            placeholder="What job are you looking for?"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          <div className="mb-4">
            <RadiusSelector value={radius} onChange={setRadius} />
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <button
              onClick={() => setJobType(null)}
              className="px-3 py-1.5 rounded-full border text-sm font-medium"
              style={
                jobType === null
                  ? { background: "var(--signal)", color: "white", borderColor: "var(--signal)" }
                  : { borderColor: "var(--line)" }
              }
            >
              Any type
            </button>
            {JOB_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => setJobType(jobType === t.value ? null : t.value)}
                className="px-3 py-1.5 rounded-full border text-sm font-medium"
                style={
                  jobType === t.value
                    ? { background: "var(--signal)", color: "white", borderColor: "var(--signal)" }
                    : { borderColor: "var(--line)" }
                }
              >
                {t.label}
              </button>
            ))}
            {categories.length > 0 && (
              <select
                value={categoryId ?? ""}
                onChange={(e) => setCategoryId(e.target.value || null)}
                className="text-sm border rounded-full px-3 py-1.5"
                style={{ borderColor: "var(--line)" }}
                aria-label="Filter by category"
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-neutral-600">
              {loading
                ? "Searching…"
                : data
                ? `${data.count} job${data.count === 1 ? "" : "s"} within ${radiusLabel(radius)}`
                : ""}
            </p>
            <div className="flex items-center gap-2">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="text-sm border rounded-full px-3 py-1.5"
                style={{ borderColor: "var(--line)" }}
                aria-label="Sort jobs"
              >
                <option value="nearest">Nearest</option>
                <option value="newest">Newest</option>
                <option value="salary_desc">Salary: High to low</option>
                <option value="salary_asc">Salary: Low to high</option>
              </select>
              <div className="flex rounded-full border overflow-hidden text-sm" style={{ borderColor: "var(--line)" }}>
                <button
                  onClick={() => setView("list")}
                  className="px-3 py-1.5"
                  style={view === "list" ? { background: "var(--signal)", color: "white" } : {}}
                >
                  List
                </button>
                <button
                  onClick={() => setView("map")}
                  className="px-3 py-1.5"
                  style={view === "map" ? { background: "var(--signal)", color: "white" } : {}}
                >
                  Map
                </button>
              </div>
            </div>
          </div>

          {loading && <SkeletonList />}

          {!loading && data && data.jobs.length === 0 && (
            <EmptyState
              title="Nothing nearby yet."
              subtitle={
                jobType || categoryId
                  ? "Try clearing your filters or expanding your search radius."
                  : "Try expanding your search radius."
              }
              radiusActions={[500, 1000].filter((m) => m > radius)}
              onExpand={setRadius}
            />
          )}

          {!loading && data && data.jobs.length > 0 && view === "list" && (
            <div className="grid gap-3">
              {data.jobs.map((job) => (
                <JobCard key={job.id} job={{ ...job, distanceLabel: job.distanceLabel }} />
              ))}
              {data.hasMore && (
                <div className="flex justify-center mt-2">
                  <button
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="px-5 py-2 rounded-full border text-sm font-medium disabled:opacity-60"
                    style={{ borderColor: "var(--line)" }}
                  >
                    {loadingMore ? "Loading…" : "Load more"}
                  </button>
                </div>
              )}
            </div>
          )}

          {!loading && data && data.jobs.length > 0 && view === "map" && geo.lat !== null && geo.lng !== null && (
            <JobsMap center={{ lat: geo.lat, lng: geo.lng }} jobs={data.jobs} />
          )}
        </>
      )}
    </div>
  );
}

function radiusLabel(m: number) {
  return m < 1000 ? `${m} m` : `${(m / 1000).toFixed(m % 1000 === 0 ? 0 : 1)} km`;
}

function LocationPrompt({ geo }: { geo: ReturnType<typeof useGeolocation> }) {
  return (
    <div
      className="rounded-2xl border p-8 text-center mt-6"
      style={{ borderColor: "var(--line)", background: "white" }}
    >
      <p className="text-lg font-medium mb-2">Find jobs around you</p>
      <p className="text-neutral-600 mb-5">
        We’ll use your device’s location to show real jobs sorted by distance.
      </p>
      <button
        onClick={geo.request}
        disabled={geo.status === "locating"}
        className="px-6 py-3 rounded-full text-white font-medium disabled:opacity-60"
        style={{ background: "var(--signal)" }}
      >
        {geo.status === "locating" ? "Getting your location…" : "📍 Use my current location"}
      </button>
    </div>
  );
}

function EmptyState({
  title,
  subtitle,
  action,
  radiusActions,
  onExpand,
}: {
  title: string;
  subtitle?: string;
  action?: { label: string; onClick: () => void };
  radiusActions?: number[];
  onExpand?: (m: number) => void;
}) {
  return (
    <div
      className="rounded-2xl border p-8 text-center mt-6"
      style={{ borderColor: "var(--line)", background: "white" }}
    >
      <p className="text-lg font-medium mb-1">{title}</p>
      {subtitle && <p className="text-neutral-600 mb-4">{subtitle}</p>}
      {action && (
        <button
          onClick={action.onClick}
          className="px-6 py-3 rounded-full text-white font-medium"
          style={{ background: "var(--signal)" }}
        >
          {action.label}
        </button>
      )}
      {radiusActions && radiusActions.length > 0 && onExpand && (
        <div className="flex justify-center gap-2 mt-2">
          {radiusActions.map((m) => (
            <button
              key={m}
              onClick={() => onExpand(m)}
              className="px-4 py-2 rounded-full border text-sm font-medium"
              style={{ borderColor: "var(--line)" }}
            >
              {radiusLabel(m)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SkeletonList() {
  return (
    <div className="grid gap-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="rounded-2xl border p-4 h-28 animate-pulse bg-neutral-100"
          style={{ borderColor: "var(--line)" }}
        />
      ))}
    </div>
  );
}

