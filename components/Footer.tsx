import Link from "next/link";
import { BD_CITIES } from "@/lib/constants";

export default function Footer() {
  return (
    <footer
      className="border-t mt-12 pb-20 md:pb-8"
      style={{ borderColor: "var(--line)", background: "white" }}
    >
      <div className="max-w-6xl mx-auto px-6 py-10 grid gap-8 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--signal)" }} />
            <span className="text-lg font-semibold tracking-tight">Near Me</span>
          </div>
          <p className="text-sm text-neutral-600">Find work. Right where you are.</p>
        </div>

        <div>
          <p className="text-sm font-semibold mb-3">For job seekers</p>
          <ul className="space-y-2 text-sm text-neutral-600">
            <li><Link href="/nearby" className="hover:underline">Find jobs near me</Link></li>
            <li><Link href="/jobs" className="hover:underline">Browse jobs by city</Link></li>
            <li><Link href="/applications" className="hover:underline">My applications</Link></li>
            <li><Link href="/saved-jobs" className="hover:underline">Saved jobs</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold mb-3">For employers</p>
          <ul className="space-y-2 text-sm text-neutral-600">
            <li><Link href="/post-job" className="hover:underline">Post a job</Link></li>
            <li><Link href="/dashboard/employer" className="hover:underline">Employer dashboard</Link></li>
            <li><Link href="/terms" className="hover:underline">Terms of Service</Link></li>
            <li><Link href="/privacy" className="hover:underline">Privacy policy</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold mb-3">Popular cities</p>
          <ul className="flex flex-wrap gap-2 text-sm text-neutral-600">
            {BD_CITIES.slice(0, 8).map((city) => (
              <li key={city}>
                <Link
                  href={`/jobs?city=${encodeURIComponent(city)}`}
                  className="px-2.5 py-1 rounded-full border hover:bg-neutral-50"
                  style={{ borderColor: "var(--line)" }}
                >
                  {city}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div
        className="max-w-6xl mx-auto px-6 py-4 border-t text-xs text-neutral-500 flex flex-wrap gap-x-4 gap-y-1"
        style={{ borderColor: "var(--line)" }}
      >
        <span>© {new Date().getFullYear()} Near Me. Made for Bangladesh.</span>
        <Link href="/terms" className="hover:underline">Terms</Link>
        <Link href="/privacy" className="hover:underline">Privacy</Link>
        <span>Never pay money to apply for a job.</span>
      </div>
    </footer>
  );
}
