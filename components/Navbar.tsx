"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/SessionProvider";
import NotificationBell from "@/components/NotificationBell";

export default function Navbar() {
  const router = useRouter();
  const { user, loading, refresh } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMenuOpen(false);
    refresh();
    router.push("/");
    router.refresh();
  }

  return (
    <header
      className="sticky top-0 z-40 border-b"
      style={{ borderColor: "var(--line)", background: "var(--paper)" }}
    >
      <nav className="max-w-6xl mx-auto flex items-center justify-between px-4 md:px-6 h-14 md:h-16">
        <Link href="/" className="flex items-center gap-2" onClick={() => setMenuOpen(false)}>
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--signal)" }} />
          <span className="text-lg font-semibold tracking-tight">Near Me</span>
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link href="/nearby" className="hover:opacity-70">Nearby</Link>
          <Link href="/jobs" className="hover:opacity-70">Browse jobs</Link>
          {!loading && !user && (
            <Link href="/post-job" className="hover:opacity-70">Post a job</Link>
          )}
          {!loading && user?.role === "employer" && (
            <Link href="/dashboard/employer" className="hover:opacity-70">Dashboard</Link>
          )}
          {!loading && user?.role === "seeker" && (
            <Link href="/dashboard/seeker" className="hover:opacity-70">Dashboard</Link>
          )}
          {!loading && user?.role === "admin" && (
            <Link href="/admin/reports" className="hover:opacity-70">Moderation</Link>
          )}
          {!loading && user ? (
            <div className="flex items-center gap-4">
              <NotificationBell />
              <Link href="/profile" className="text-neutral-600 hover:opacity-70">
                Hi, {user.name.split(" ")[0]}
              </Link>
              <button
                onClick={logout}
                className="px-4 py-2 rounded-full border text-sm font-medium hover:bg-neutral-100"
                style={{ borderColor: "var(--line)" }}
              >
                Log out
              </button>
            </div>
          ) : !loading ? (
            <>
              <Link href="/login" className="hover:opacity-70">Log in</Link>
              <Link
                href="/register"
                className="px-4 py-2 rounded-full text-white text-sm font-medium"
                style={{ background: "var(--signal)" }}
              >
                Sign up
              </Link>
            </>
          ) : null}
        </div>

        {/* Mobile: quick auth action + menu toggle */}
        <div className="flex md:hidden items-center gap-2">
          {!loading && user ? (
            <>
              <NotificationBell />
              <button
                onClick={logout}
                className="px-3 py-1.5 rounded-full border text-xs font-medium"
                style={{ borderColor: "var(--line)" }}
              >
                Log out
              </button>
            </>
          ) : !loading ? (
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-full text-white text-xs font-medium"
              style={{ background: "var(--signal)" }}
            >
              Log in
            </Link>
          ) : null}
          <button
            aria-label="Menu"
            onClick={() => setMenuOpen((v) => !v)}
            className="w-9 h-9 flex items-center justify-center rounded-full border"
            style={{ borderColor: "var(--line)" }}
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </nav>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div
          className="md:hidden border-t px-4 py-3 flex flex-col gap-3 text-sm font-medium"
          style={{ borderColor: "var(--line)", background: "var(--paper)" }}
        >
          <Link href="/nearby" onClick={() => setMenuOpen(false)}>📍 Nearby</Link>
          <Link href="/jobs" onClick={() => setMenuOpen(false)}>Browse jobs</Link>
          {!loading && !user && (
            <Link href="/post-job" onClick={() => setMenuOpen(false)}>Post a job</Link>
          )}
          {!loading && user?.role === "employer" && (
            <Link href="/dashboard/employer" onClick={() => setMenuOpen(false)}>Dashboard</Link>
          )}
          {!loading && user?.role === "seeker" && (
            <Link href="/dashboard/seeker" onClick={() => setMenuOpen(false)}>Dashboard</Link>
          )}
          {!loading && user?.role === "admin" && (
            <Link href="/admin/reports" onClick={() => setMenuOpen(false)}>Moderation</Link>
          )}
          {!loading && user ? (
            <>
              <Link href="/profile" onClick={() => setMenuOpen(false)}>
                Signed in as {user.name}
              </Link>
              <button onClick={logout} className="text-left text-red-600">
                Log out
              </button>
            </>
          ) : !loading ? (
            <Link href="/register" onClick={() => setMenuOpen(false)}>
              Sign up
            </Link>
          ) : null}
        </div>
      )}
    </header>
  );
}
