import { NextResponse } from "next/server";
import { getSession, type SessionPayload } from "@/lib/auth";

/**
 * Every /api/admin/* route needs the same check, so it lives here instead
 * of being copy-pasted: signed in, and role === "admin". Returns the
 * session on success, or a ready-to-return 401/403 response on failure —
 * callers do `const gate = await requireAdmin(); if (gate instanceof
 * NextResponse) return gate;`.
 */
export async function requireAdmin(): Promise<SessionPayload | NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  return session;
}
