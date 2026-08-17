import Link from "next/link";

const STEPS_SEEKER = [
  { title: "Turn on location", body: "One tap. We only use it to find work near you." },
  { title: "Discover nearby jobs", body: "See real jobs sorted by exact walking distance." },
  { title: "Apply instantly", body: "Use your saved profile — no repeated forms." },
];

const STEPS_EMPLOYER = [
  { title: "Post your job", body: "Title, pay, and what you need — five minutes, done." },
  { title: "Set your location", body: "Drop a pin at your storefront or worksite." },
  { title: "Find nearby candidates", body: "People already close by see it first." },
];

const CATEGORIES = [
  "Sales", "Retail", "Restaurant", "Delivery", "Driver", "Office Assistant",
  "Customer Service", "Teaching", "Security", "Cleaning", "Construction", "Part-time",
];

export default function HomePage() {
  return (
    <div>
      {/* Hero — the proximity radar is the one signature element on this page */}
      <section className="max-w-6xl mx-auto px-6 pt-14 pb-16 md:pt-20 md:pb-24 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <p
            className="text-sm font-semibold tracking-wide uppercase mb-4"
            style={{ color: "var(--signal)" }}
          >
            Hyperlocal jobs
          </p>
          <h1 className="text-5xl md:text-6xl font-semibold tracking-tight leading-[1.05]">
            Find work.
            <br />
            Right where you are.
          </h1>
          <p className="mt-5 text-lg text-neutral-600 max-w-md">
            Discover jobs around you and connect with local employers — starting
            as close as 100 meters from where you’re standing.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/nearby"
              className="px-6 py-3.5 rounded-full text-white font-medium"
              style={{ background: "var(--signal)" }}
            >
              📍 Find jobs near me
            </Link>
            <Link
              href="/post-job"
              className="px-6 py-3.5 rounded-full font-medium border"
              style={{ borderColor: "var(--line)" }}
            >
              Post a job
            </Link>
          </div>
        </div>

        {/* Signature: proximity radar with a live-looking nearby list */}
        <div className="relative flex items-center justify-center h-72 md:h-96">
          <div className="relative w-40 h-40">
            <span className="radar-ring" />
            <span className="radar-ring" style={{ animationDelay: "0.9s" }} />
            <span className="radar-ring" style={{ animationDelay: "1.8s" }} />
            <div
              className="absolute inset-0 m-auto w-4 h-4 rounded-full"
              style={{ background: "var(--signal)" }}
            />
          </div>
          <div
            className="absolute bottom-2 right-0 md:right-4 w-64 rounded-2xl border bg-white p-4 shadow-lg"
            style={{ borderColor: "var(--line)" }}
          >
            <p className="text-xs font-semibold text-neutral-500 mb-3">📍 Jobs near you</p>
            <ul className="space-y-3 text-sm">
              <li className="flex justify-between">
                <span>Salesman · ABC Fashion</span>
                <span className="font-medium" style={{ color: "var(--harbor)" }}>82 m</span>
              </li>
              <li className="flex justify-between">
                <span>Cashier · Local Mart</span>
                <span className="font-medium" style={{ color: "var(--harbor)" }}>140 m</span>
              </li>
              <li className="flex justify-between">
                <span>Helper · XYZ Restaurant</span>
                <span className="font-medium" style={{ color: "var(--harbor)" }}>320 m</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-6 py-14 grid md:grid-cols-2 gap-12">
        <div>
          <h2 className="text-xl font-semibold mb-5">For job seekers</h2>
          <ol className="space-y-4">
            {STEPS_SEEKER.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span
                  className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-semibold text-white"
                  style={{ background: "var(--signal)" }}
                >
                  {i + 1}
                </span>
                <div>
                  <p className="font-medium">{s.title}</p>
                  <p className="text-sm text-neutral-600">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2 className="text-xl font-semibold mb-5">For employers</h2>
          <ol className="space-y-4">
            {STEPS_EMPLOYER.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span
                  className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-semibold text-white"
                  style={{ background: "var(--harbor)" }}
                >
                  {i + 1}
                </span>
                <div>
                  <p className="font-medium">{s.title}</p>
                  <p className="text-sm text-neutral-600">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-6xl mx-auto px-6 py-14">
        <h2 className="text-xl font-semibold mb-5">Popular categories</h2>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <span
              key={c}
              className="px-4 py-2 rounded-full text-sm border"
              style={{ borderColor: "var(--line)" }}
            >
              {c}
            </span>
          ))}
        </div>
      </section>

      {/* Trust & safety */}
      <section className="max-w-6xl mx-auto px-6 py-14">
        <div
          className="rounded-2xl border p-6 md:p-8"
          style={{ borderColor: "var(--line)", background: "#fff" }}
        >
          <h2 className="text-xl font-semibold mb-2">Trust & safety</h2>
          <p className="text-neutral-600 max-w-2xl">
            Never pay money to apply for a job. Employers can earn a verified
            badge, and you can report any listing that looks fake, scammy, or
            wrong.
          </p>
        </div>
      </section>
    </div>
  );
}
