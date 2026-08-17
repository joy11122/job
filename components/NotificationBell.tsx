"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/SessionProvider";

interface NotificationRow {
  id: string;
  type: string;
  message: string;
  read: boolean;
  created_at: string;
}

const POLL_MS = 30_000;

// Notifications don't carry a direct link to the job/application they're
// about (see lib/models/Notification.ts) — just a type + message — so this
// is a best-effort destination by type rather than a deep link.
function linkForType(type: string): string {
  return type === "new_application" ? "/dashboard/employer" : "/applications";
}

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export default function NotificationBell() {
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationRow[] | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications/unread-count");
      const data = await res.json();
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      // Silent — this is a background poll, not worth surfacing an error for.
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, POLL_MS);
    return () => clearInterval(interval);
  }, [user, fetchUnreadCount]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next && notifications === null) {
      try {
        const res = await fetch("/api/notifications");
        const data = await res.json();
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      } catch {
        setNotifications([]);
      }
    }
  }

  async function markRead(id: string) {
    setNotifications((prev) =>
      prev ? prev.map((n) => (n.id === id ? { ...n, read: true } : n)) : prev
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    fetch(`/api/notifications/${id}`, { method: "PATCH" }).catch(() => {});
  }

  async function markAllRead() {
    setNotifications((prev) => (prev ? prev.map((n) => ({ ...n, read: true })) : prev));
    setUnreadCount(0);
    fetch("/api/notifications/read-all", { method: "POST" }).catch(() => {});
  }

  if (!user) return null;

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={toggleOpen}
        aria-label="Notifications"
        className="relative w-9 h-9 flex items-center justify-center rounded-full hover:bg-neutral-100"
      >
        <span className="text-lg leading-none" aria-hidden>
          🔔
        </span>
        {unreadCount > 0 && (
          <span
            className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] leading-4 text-white text-center font-semibold"
            style={{ background: "var(--marigold)" }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border shadow-lg z-50 overflow-hidden"
          style={{ borderColor: "var(--line)", background: "var(--paper)" }}
        >
          <div
            className="flex items-center justify-between px-4 py-2.5 border-b text-sm font-medium"
            style={{ borderColor: "var(--line)" }}
          >
            <span>Notifications</span>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs font-medium underline">
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications === null ? (
              <p className="px-4 py-6 text-sm text-neutral-500 text-center">Loading…</p>
            ) : notifications.length === 0 ? (
              <p className="px-4 py-6 text-sm text-neutral-500 text-center">
                No notifications yet.
              </p>
            ) : (
              notifications.slice(0, 8).map((n) => (
                <Link
                  key={n.id}
                  href={linkForType(n.type)}
                  onClick={() => {
                    if (!n.read) markRead(n.id);
                    setOpen(false);
                  }}
                  className="block px-4 py-3 border-b last:border-b-0 hover:bg-neutral-50"
                  style={{ borderColor: "var(--line)" }}
                >
                  <div className="flex items-start gap-2">
                    {!n.read && (
                      <span
                        className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ background: "var(--signal)" }}
                      />
                    )}
                    <div className={n.read ? "opacity-70" : ""}>
                      <p className="text-sm">{n.message}</p>
                      <p className="text-xs text-neutral-500 mt-0.5">{timeAgo(n.created_at)}</p>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>

          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block px-4 py-2.5 text-center text-sm font-medium border-t hover:bg-neutral-50"
            style={{ borderColor: "var(--line)" }}
          >
            See all
          </Link>
        </div>
      )}
    </div>
  );
}
