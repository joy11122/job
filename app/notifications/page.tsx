"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/SessionProvider";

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

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function NotificationsPage() {
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    if (!sessionLoading && !user) router.push("/login");
  }, [sessionLoading, user, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      setNotifications(data.notifications ?? []);
      setHasMore(Boolean(data.hasMore));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  async function loadMore() {
    if (notifications.length === 0) return;
    setLoadingMore(true);
    try {
      const oldest = notifications[notifications.length - 1];
      const res = await fetch(
        `/api/notifications?before=${encodeURIComponent(oldest.created_at)}`
      );
      const data = await res.json();
      setNotifications((prev) => [...prev, ...(data.notifications ?? [])]);
      setHasMore(Boolean(data.hasMore));
    } finally {
      setLoadingMore(false);
    }
  }

  async function markRead(id: string) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    fetch(`/api/notifications/${id}`, { method: "PATCH" }).catch(() => {});
  }

  async function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    fetch("/api/notifications/read-all", { method: "POST" }).catch(() => {});
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Notifications</h1>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="text-sm font-medium underline">
            Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-neutral-500">Loading…</p>
      ) : notifications.length === 0 ? (
        <p className="text-sm text-neutral-500">You don&apos;t have any notifications yet.</p>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--line)" }}>
          {notifications.map((n) => (
            <Link
              key={n.id}
              href={linkForType(n.type)}
              onClick={() => !n.read && markRead(n.id)}
              className="block px-4 py-3.5 border-b last:border-b-0 hover:bg-neutral-50"
              style={{ borderColor: "var(--line)" }}
            >
              <div className="flex items-start gap-3">
                {!n.read && (
                  <span
                    className="mt-1.5 w-2 h-2 rounded-full shrink-0"
                    style={{ background: "var(--signal)" }}
                  />
                )}
                <div className={n.read ? "opacity-70" : ""}>
                  <p className="text-sm">{n.message}</p>
                  <p className="text-xs text-neutral-500 mt-1">{formatDate(n.created_at)}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {hasMore && (
        <button
          onClick={loadMore}
          disabled={loadingMore}
          className="mt-4 w-full py-2.5 rounded-xl border text-sm font-medium hover:bg-neutral-50 disabled:opacity-60"
          style={{ borderColor: "var(--line)" }}
        >
          {loadingMore ? "Loading…" : "Load more"}
        </button>
      )}
    </div>
  );
}
