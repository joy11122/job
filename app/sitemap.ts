import { MetadataRoute } from "next";
import { connectDB } from "@/lib/db";
import { Job } from "@/lib/models";

// Sitemap needs a live DB connection to list job URLs, so it can't be
// statically generated at build time (no MONGODB_URI available in CI/build
// environments) — render it per-request instead.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://nearme.example.com";

  let jobs: { _id: unknown; updated_at: Date }[] = [];
  try {
    await connectDB();
    jobs = await Job.find({ status: "active" }).select("_id updated_at").limit(5000).lean();
  } catch (err) {
    // If the DB isn't reachable, still serve a valid sitemap with the
    // static routes rather than a 500.
    console.error("sitemap: failed to load jobs:", err);
  }

  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/nearby`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/post-job`, changeFrequency: "monthly", priority: 0.5 },
    ...jobs.map((j) => ({
      url: `${base}/jobs/${j._id}`,
      lastModified: j.updated_at,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];
}
