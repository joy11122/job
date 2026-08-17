"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface NotificationRow {
  id: string;
  type: string;
  message: string;
  read: boolean;
  created_at: string;
}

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

const VISIBLE_COUNT = 5;

export default function DashboardNotifications() {
  const [notifications, setNotifications] = useState<NotificationRow[] | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => {
        setNotifications(d.notifications ?? []);
        setUnreadCount(d.unreadCount ?? 0);
      })
      .catch(() => setNotifications([]));
  }, []);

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

  // Loading — render nothing rather than a placeholder skeleton, since
  // this section is secondary to the rest of the dashboard and a flash of
  // "loading" text here would be more distracting than useful.
  if (notifications === null || notifications.length === 0) return null;

  const visible = notifications.slice(0, VISIBLE_COUNT);

  return (
    <section
      className="rounded-2xl border p-5 mb-6"
      style={{ borderColor: "var(--line)", background: "white" }}
    >
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">Notifications</h2>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="text-sm underline">
              Mark all read
            </button>
          )}
          <Link href="/notifications" className="text-sm underline">
            View all
          </Link>
        </div>
      </div>

      <ul className="space-y-1">
        {visible.map((n) => (
          <li key={n.id}>
            <Link
              href={linkForType(n.type)}
              onClick={() => !n.read && markRead(n.id)}
              className="flex items-start gap-2 rounded-lg px-2 py-2 -mx-2 hover:bg-neutral-50"
            >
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
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
