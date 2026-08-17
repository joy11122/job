/**
 * Syncs MongoDB's actual indexes to match what each Mongoose schema
 * currently declares — adds missing indexes, and drops/rebuilds any that
 * don't match the schema anymore (e.g. a unique index that used to be
 * built without `sparse: true`, or a field that isn't indexed at all
 * yet).
 *
 * Why this exists: Mongoose's `autoIndex` (on by default) only ever
 * ADDS indexes it finds missing — it never fixes an existing index that
 * was built with the wrong options. So if a schema changes (e.g. a
 * unique index gains `sparse: true` after the index was already created
 * in Atlas), the old, wrong index just keeps sitting there silently
 * until it causes a duplicate-key error like:
 *   E11000 duplicate key error ... index: facebook_id_1 dup key: { facebook_id: null }
 * `syncIndexes()` is the fix for that drift — it diffs schema vs. DB and
 * drops/rebuilds anything that doesn't match, for every model at once.
 *
 * Run with: npm run sync-indexes
 * Safe to run any time (locally or against production) — it's a no-op
 * if every collection's indexes already match their schema.
 */
import { connectDB } from "../lib/db";
import {
  User,
  JobSeekerProfile,
  EmployerProfile,
  Category,
  Job,
  Application,
  SavedJob,
  Notification,
  Report,
} from "../lib/models";

const models = [
  User,
  JobSeekerProfile,
  EmployerProfile,
  Category,
  Job,
  Application,
  SavedJob,
  Notification,
  Report,
];

async function main() {
  await connectDB();

  for (const model of models) {
    console.log(`Syncing indexes for ${model.modelName}...`);
    // syncIndexes() = diff schema-declared indexes against what's
    // actually in MongoDB, drop anything extra/mismatched, build
    // anything missing. Returns the names of indexes it dropped.
    const dropped = await model.syncIndexes();
    if (dropped.length > 0) {
      console.log(`  dropped & rebuilt: ${dropped.join(", ")}`);
    } else {
      console.log(`  already in sync`);
    }
  }

  console.log("\nDone.");
  process.exit(0);
}

main().catch((err) => {
  console.error("sync-indexes failed:", err);
  process.exit(1);
});
