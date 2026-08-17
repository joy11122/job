# Near Me — "Find work. Right where you are."

A hyperlocal job marketplace. This build focuses on the **core USP**: real
browser geolocation → real radius-based nearby search → real apply flow,
with real authentication and authorization behind all of it. Nothing here
is faked or hardcoded — the "82m away" style results come from an actual
Haversine distance calculation against real stored coordinates.

## What's implemented and tested end-to-end

- **Auth**: register/login/logout, bcrypt password hashing, JWT sessions in
  httpOnly cookies, plus Google/Facebook OAuth. Passwords are never stored
  in plain text.
- **Nearby search (the core feature)**: `GET /api/jobs/nearby?lat&lng&radius`
  does a bounding-box pre-filter + exact Haversine distance calc, filters to
  the radius, sorts by distance (or newest/salary), and formats distance
  without false precision ("82 m away", not "82.384928 m"). Verified live at
  100m / 500m / 1km radii against seeded Khulna data — each tier returns a
  different, correctly-ordered result set.
- **Map view** — `/nearby` and job-detail pages render a real interactive
  map (Leaflet + free OpenStreetMap tiles), no API key required.
- **Jobs**: create (employer-only, requires lat/lng before publishing),
  view, edit, delete — all with server-side ownership checks, never trusting
  client-supplied role/ownership claims.
- **Applications**: apply (seeker-only), duplicate-prevention enforced at
  the database level (`UNIQUE(job_id, seeker_id)`) with a friendly error,
  status updates restricted to the owning employer, withdraw restricted to
  the owning seeker.
- **File uploads** (CVs, profile photos, employer logos) via S3-compatible
  object storage (Cloudflare R2 or AWS S3).
- **Employer phone verification** — SMS OTP via Twilio, backs a "verified"
  badge on employer listings.
- **In-app notifications** — bell + feed for new applications/status
  changes, backed by the `notifications` collection.
- **Reporting + moderation** — seekers can report a listing; a listing is
  auto-flagged and pulled from public search once enough distinct users
  report it; admins review and resolve reports at `/admin/reports`
  (restore the listing or remove it, which also resolves the reports).
- **Job expiration** — jobs past their `application_deadline` are excluded
  from nearby search and browse results immediately, and a daily Vercel
  Cron job (`vercel.json` → `/api/cron/expire-jobs`) sweeps them to
  `status="expired"` so dashboards and admin views reflect it too. Set
  `CRON_SECRET` in production so the endpoint isn't publicly callable.
- **Pages**: landing page, register/login, `/nearby` (the core "press 100m
  → see real distances" flow using `navigator.geolocation` with permission
  /timeout/unsupported/insecure-context handling and expand-radius empty
  states), job detail + apply panel, post-job (with location capture),
  seeker dashboard, employer dashboard, applicant management, applications
  tracker, saved jobs, profile, admin moderation queue, terms, privacy
  policy, robots.txt, sitemap.xml.
- Build, typecheck, and lint all pass clean (`npm run build`, `npx tsc
  --noEmit`, `npm run lint`).

## Running it

```bash
npm install
npm run seed     # loads demo jobs around Khulna + demo seeker/employer/admin accounts
npm run dev       # http://localhost:3000
```

Copy `.env.example` to `.env.local` first — at minimum you need
`MONGODB_URI` and `NEXTAUTH_SECRET`. Everything else (OAuth, object
storage, email, SMS, rate limiting) degrades gracefully in local dev: it
logs to the console instead of failing, so you can exercise every flow
before wiring up real third-party accounts. See the comments in
`.env.example` for where to get each credential.

Demo seeker login: `seeker.demo@nearme.test` / `Demo1234!`
Demo admin login: `admin.demo@nearme.test` / `Demo1234!`
Demo seeker's test coordinates (paste into browser devtools location
override, or just stand near Shib Bari Circle, Khulna): `22.8158, 89.5657`

## What's intentionally not done yet

- **Real third-party credentials** — Google/Facebook OAuth, object storage,
  Resend (email), Twilio (SMS), and Upstash (rate limiting) all have
  working integration code, but need real API keys in production; without
  them the relevant feature no-ops (and logs a warning) rather than
  breaking the rest of the app.
- **Automated tests** are limited to the pure geo/validation/serialization
  helpers under `lib/` (see `npm test`) — there's no route-level or
  end-to-end test suite yet.

## Tests

```bash
npm test
```

Unit tests cover the parts of `lib/` that are pure functions (distance
math, bounding-box pre-filter, distance formatting, request validation,
row serialization) — the things most likely to silently regress and
easiest to test without a live database.

## Project structure

```
app/                 Next.js App Router pages + API routes
components/           Shared UI (Navbar, JobCard, RadiusSelector, ...)
lib/                  db, auth, geo, validation, geolocation hook
database/             Mongo seed script
```
