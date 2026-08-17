import { createClient, SupabaseClient } from "@supabase/supabase-js";
import crypto from "crypto";

// Supabase Storage. Requires a PUBLIC bucket named by SUPABASE_STORAGE_BUCKET
// (Storage → Create bucket → toggle "Public bucket" in the Supabase
// dashboard) — the app has no Supabase Auth, so access control for
// uploads/deletes happens entirely server-side in app/api/upload/route.ts
// via the service_role key, same as the old S3 setup. Reads are plain
// public URLs, same as before.

export function isStorageConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.SUPABASE_STORAGE_BUCKET
  );
}

function getClient(): SupabaseClient {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
}

export async function uploadFile(params: {
  buffer: Buffer;
  contentType: string;
  keyPrefix: string; // "cv" | "photo" | "logo"
  extension: string;
}): Promise<string> {
  if (!isStorageConfigured()) {
    throw new Error(
      "Object storage isn't configured — set SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY/SUPABASE_STORAGE_BUCKET."
    );
  }

  const bucket = process.env.SUPABASE_STORAGE_BUCKET!;
  // Random key, not the original filename — avoids path traversal, name
  // collisions, and leaking anything sensitive someone named their file.
  const key = `${params.keyPrefix}/${crypto.randomUUID()}.${params.extension}`;

  const { error } = await getClient()
    .storage.from(bucket)
    .upload(key, params.buffer, { contentType: params.contentType, upsert: false });

  if (error) throw error;

  const {
    data: { publicUrl },
  } = getClient().storage.from(bucket).getPublicUrl(key);

  return publicUrl;
}

/** Best-effort cleanup of the file being replaced — a failure here just leaves an orphaned object, never blocks the new upload. */
export async function deleteFileByUrl(url: string): Promise<void> {
  if (!isStorageConfigured() || !url) return;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET!;

  // Public URLs look like: <SUPABASE_URL>/storage/v1/object/public/<bucket>/<key>
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return;
  const key = decodeURIComponent(url.slice(idx + marker.length));
  if (!key) return;

  try {
    const { error } = await getClient().storage.from(bucket).remove([key]);
    if (error) throw error;
  } catch (err) {
    console.error("Failed to delete replaced file from storage:", err);
  }
}
