// The app was originally written against SQLite rows, which are plain
// objects with an `id` string field. Mongoose documents use `_id`
// (an ObjectId) instead. Rather than touch every `.id` reference across
// the app (API responses, server components, client components), we
// normalize every document read from Mongo into that same flat shape:
// `{ id: "...", ...otherFields }` with no `_id`/`__v`.
//
// Use with `.lean()` query results (plain JS objects, no Mongoose
// document overhead) — that's the pattern used everywhere in this app,
// matching how better-sqlite3/node:sqlite returned plain rows.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LeanDoc = Record<string, any>;

export function withId<T extends LeanDoc>(doc: T): Omit<T, "_id" | "__v"> & { id: string } {
  const { _id, __v: _unusedVersionKey, ...rest } = doc;
  return { id: String(_id), ...rest } as Omit<T, "_id" | "__v"> & { id: string };
}

export function withIds<T extends LeanDoc>(docs: T[]): (Omit<T, "_id" | "__v"> & { id: string })[] {
  return docs.map(withId);
}
