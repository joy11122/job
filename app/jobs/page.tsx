"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import JobCard, { JobCardData } from "@/components/JobCard";
import { BD_CITIES } from "@/lib/constants";

interface JobRow {
  id: string;
  title: string;
  business_name: string | null;
  logo_url: string | null;
  salary_min: number | null;
  salary_max: number | null;
  job_type: string | null;
  city: string | null;
}

const PAGE_SIZE = 20;

function BrowseJobsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cityParam = searchParams.get("city") ?? "";

  const [city, setCity] = useState(cityParam);
  const [query, setQuery] = useState("");
  const [jobs, setJobs] = useState<JobRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: sync local filter state when the URL's ?city= changes externally (e.g. footer/Link navigation), the documented pattern for syncing with an external source
    setCity(cityParam);
  }, [cityParam]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: fetch-on-dependency-change data loading pattern, same as /nearby
    setLoading(true);
    setPage(1);
    const params = new URLSearchParams({ page: "1", pageSize: String(PAGE_SIZE) });
    if (city) params.set("city", city);
    if (query) params.set("q", query);
    fetch(`/api/jobs?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setJobs(d.jobs);
        setTotal(d.total ?? 0);
        setHasMore(Boolean(d.hasMore));
      })
      .finally(() => setLoading(false));
  }, [city, query]);

  function loadMore() {
    const nextPage = page + 1;
    setLoadingMore(true);
    const params = new URLSearchParams({
      page: String(nextPage),
      pageSize: String(PAGE_SIZE),
    });
    if (city) params.set("city", city);
    if (query) params.set("q", query);
    fetch(`/api/jobs?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setJobs((prev) => [...(prev ?? []), ...d.jobs]);
        setPage(nextPage);
        setHasMore(Boolean(d.hasMore));
      })
      .finally(() => setLoadingMore(false));
  }

  function selectCity(c: string) {
    setCity(c);
    const params = new URLSearchParams(searchParams.toString());
    if (c) params.set("city", c);
    else params.delete("city");
    router.replace(`/jobs?${params.toString()}`);
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-semibold mb-1">Browse jobs</h1>
      <p className="text-neutral-600 mb-5">Filter by city across Bangladesh.</p>

      <input
        className="input mb-4"
        placeholder="Search job title or description…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6">
        <button
          onClick={() => selectCity("")}
          className="shrink-0 px-4 py-2 rounded-full text-sm font-medium border"
          style={
            !city
              ? { background: "var(--signal)", borderColor: "var(--signal)", color: "white" }
              : { borderColor: "var(--line)" }
          }
        >
          All cities
        </button>
        {BD_CITIES.map((c) => (
          <button
            key={c}
            onClick={() => selectCity(c)}
            className="shrink-0 px-4 py-2 rounded-full text-sm font-medium border"
            style={
              city === c
                ? { background: "var(--signal)", borderColor: "var(--signal)", color: "white" }
                : { borderColor: "var(--line)" }
            }
          >
            {c}
          </button>
        ))}
      </div>

      <p className="text-sm text-neutral-600 mb-4">
        {loading
          ? "Searching…"
          : `${total} job${total === 1 ? "" : "s"}${city ? ` in ${city}` : ""}`}
      </p>

      {loading ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-2xl border p-4 h-28 animate-pulse bg-neutral-100"
              style={{ borderColor: "var(--line)" }}
            />
          ))}
        </div>
      ) : jobs && jobs.length > 0 ? (
        <>
          <div className="grid gap-3">
            {jobs.map((j) => (
              <JobCard
                key={j.id}
                job={
                  {
                    id: j.id,
                    title: j.title,
                    businessName: j.business_name,
                    logoUrl: j.logo_url,
                    salaryMin: j.salary_min,
                    salaryMax: j.salary_max,
                    jobType: j.job_type,
                  } as JobCardData
                }
              />
            ))}
          </div>
          {hasMore && (
            <div className="flex justify-center mt-5">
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
        </>
      ) : (
        <div
          className="rounded-2xl border p-8 text-center"
          style={{ borderColor: "var(--line)", background: "white" }}
        >
          <p className="font-medium mb-1">No jobs found{city ? ` in ${city}` : ""}.</p>
          <p className="text-neutral-600">Try a different city or clear your search.</p>
        </div>
      )}
    </div>
  );
}

export default function BrowseJobsPage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto px-6 py-8">Loading…</div>}>
      <BrowseJobsInner />
    </Suspense>
  );
}
