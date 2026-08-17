import { NextRequest, NextResponse } from "next/server";
import { findNearbyJobs, formatDistance } from "@/lib/geo";
import { nearbyQuerySchema } from "@/lib/validation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { SavedJob } from "@/lib/models";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const parsed = nearbyQuerySchema.safeParse({
    lat: searchParams.get("lat"),
    lng: searchParams.get("lng"),
    radius: searchParams.get("radius") ?? undefined,
    categoryId: searchParams.get("categoryId") ?? undefined,
    jobType: searchParams.get("jobType") ?? undefined,
    q: searchParams.get("q") ?? undefined,
    sort: searchParams.get("sort") ?? undefined,
    page: searchParams.get("page") ?? undefined,
    pageSize: searchParams.get("pageSize") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "lat and lng are required and must be valid coordinates" },
      { status: 400 }
    );
  }

  const { lat, lng, radius, categoryId, jobType, q, sort, page, pageSize } = parsed.data;

  const { rows, total } = await findNearbyJobs({
    lat,
    lng,
    radiusMeters: radius,
    categoryId,
    jobType,
    query: q,
    sort,
    page,
    pageSize,
  });

  // Only look up saved state for a logged-in seeker, and only for jobs on
  // this page — the heart on JobCard needs to know its initial state
  // without an extra request per card.
  const session = await getSession();
  let savedIds = new Set<string>();
  if (session && rows.length > 0) {
    await connectDB();
    const saved = await SavedJob.find({
      seeker_id: session.userId,
      job_id: { $in: rows.map((j) => j.id) },
    })
      .select("job_id")
      .lean();
    savedIds = new Set(saved.map((s) => s.job_id));
  }

  return NextResponse.json({
    center: { lat, lng },
    radiusMeters: radius,
    count: total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
    jobs: rows.map((j) => ({
      id: j.id,
      title: j.title,
      businessName: j.business_name,
      logoUrl: j.logo_url,
      salaryMin: j.salary_min,
      salaryMax: j.salary_max,
      salaryType: j.salary_type,
      jobType: j.job_type,
      lat: j.lat,
      lng: j.lng,
      distanceMeters: Math.round(j.distance_meters),
      distanceLabel: formatDistance(j.distance_meters),
      createdAt: j.created_at,
      saved: savedIds.has(j.id),
    })),
  });
}
