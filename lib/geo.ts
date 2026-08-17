import { connectDB } from "./db";
import { Job, EmployerProfile } from "./models";

const EARTH_RADIUS_M = 6371000;

/** Great-circle distance between two coordinates, in meters. */
export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_M * c;
}

/** Format a distance the way the product spec wants: no false precision. */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m away`;
  return `${(meters / 1000).toFixed(1)} km away`;
}

/**
 * Roughly converts a radius in meters to a lat/lng bounding box so we can
 * cheaply pre-filter documents with indexed range queries before doing the
 * exact (and more expensive) Haversine calculation on the much smaller
 * remaining set. This is the same two-step strategy MongoDB's own
 * $geoWithin/$centerSphere use internally via a 2d/2dsphere index, done by
 * hand here so the lat/lng stay plain numbers (matching the rest of the
 * schema) instead of GeoJSON.
 */
function boundingBox(lat: number, lng: number, radiusMeters: number) {
  const latDelta = radiusMeters / 111320; // ~meters per degree latitude
  const lngDelta =
    radiusMeters / (111320 * Math.cos((lat * Math.PI) / 180) || 1);
  return {
    minLat: lat - latDelta,
    maxLat: lat + latDelta,
    minLng: lng - lngDelta,
    maxLng: lng + lngDelta,
  };
}

export interface NearbyJobRow {
  id: string;
  title: string;
  employer_id: string;
  business_name: string | null;
  logo_url: string | null;
  category_id: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_type: string | null;
  job_type: string | null;
  lat: number;
  lng: number;
  created_at: string;
  distance_meters: number;
}

export interface NearbyJobsResult {
  rows: NearbyJobRow[];
  /** Total matches within the radius, before pagination is applied. */
  total: number;
}

/**
 * Slices a results array for page-based pagination. Pulled out as its own
 * function so the offset math (clamping, out-of-range pages) is unit
 * testable without a database.
 */
export function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const safePage = Math.max(1, Math.floor(page));
  const offset = (safePage - 1) * pageSize;
  return items.slice(offset, offset + pageSize);
}

export async function findNearbyJobs(params: {
  lat: number;
  lng: number;
  radiusMeters: number;
  categoryId?: string;
  jobType?: string;
  query?: string;
  sort?: "nearest" | "newest" | "salary_asc" | "salary_desc";
  page?: number;
  pageSize?: number;
}): Promise<NearbyJobsResult> {
  const {
    lat,
    lng,
    radiusMeters,
    categoryId,
    jobType,
    query,
    sort = "nearest",
    page = 1,
    pageSize = 20,
  } = params;
  await connectDB();
  const box = boundingBox(lat, lng, radiusMeters);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter: Record<string, any> = {
    status: "active",
    flagged: { $ne: true },
    lat: { $gte: box.minLat, $lte: box.maxLat },
    lng: { $gte: box.minLng, $lte: box.maxLng },
  };
  const deadlineOr = [
    { application_deadline: null },
    { application_deadline: { $gte: new Date().toISOString() } },
  ];

  if (categoryId) {
    filter.category_id = categoryId;
  }
  if (jobType) {
    filter.job_type = jobType;
  }
  if (query) {
    // Both the deadline check and the search are OR-groups, so combine
    // them under $and (Mongo can't have two top-level $or keys).
    filter.$and = [
      { $or: deadlineOr },
      {
        $or: [
          { title: new RegExp(escapeRegex(query), "i") },
          { description: new RegExp(escapeRegex(query), "i") },
        ],
      },
    ];
  } else {
    filter.$or = deadlineOr;
  }

  const jobs = await Job.find(filter)
    .select("_id title employer_id category_id salary_min salary_max salary_type job_type lat lng created_at")
    .lean();

  const employerIds = [...new Set(jobs.map((j) => j.employer_id))];
  const employerProfiles = await EmployerProfile.find({ user_id: { $in: employerIds } })
    .select("user_id business_name logo_url")
    .lean();
  const employerMap = new Map(employerProfiles.map((e) => [e.user_id, e]));

  // Exact-distance filter (the bounding box is a rectangle, the radius is a
  // circle, so we still need this pass) + sort.
  const results: NearbyJobRow[] = jobs
    .map((j) => {
      const employer = employerMap.get(j.employer_id);
      return {
        id: String(j._id),
        title: j.title,
        employer_id: j.employer_id,
        business_name: employer?.business_name ?? null,
        logo_url: employer?.logo_url ?? null,
        category_id: j.category_id ?? null,
        salary_min: j.salary_min ?? null,
        salary_max: j.salary_max ?? null,
        salary_type: j.salary_type ?? null,
        job_type: j.job_type ?? null,
        lat: j.lat,
        lng: j.lng,
        created_at:
          (j.created_at as unknown as Date)?.toISOString?.() ?? String(j.created_at),
        distance_meters: haversineMeters(lat, lng, j.lat, j.lng),
      };
    })
    .filter((r) => r.distance_meters <= radiusMeters);

  switch (sort) {
    case "newest":
      results.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      break;
    case "salary_asc":
      results.sort((a, b) => (a.salary_min ?? 0) - (b.salary_min ?? 0));
      break;
    case "salary_desc":
      results.sort((a, b) => (b.salary_max ?? 0) - (a.salary_max ?? 0));
      break;
    default:
      results.sort((a, b) => a.distance_meters - b.distance_meters);
  }

  // Sorted first, sliced second — pagination has to apply after sort so
  // page 2 picks up where page 1's ordering left off, not an arbitrary
  // slice of unsorted matches.
  return { rows: paginate(results, page, pageSize), total: results.length };
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
