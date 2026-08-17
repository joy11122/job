import mongoose, { Schema, model, models } from "mongoose";

export interface ApplicationDoc {
  _id: mongoose.Types.ObjectId;
  job_id: string;
  seeker_id: string;
  cover_message?: string | null;
  cv_url?: string | null;
  status:
    | "applied"
    | "viewed"
    | "shortlisted"
    | "interview"
    | "rejected"
    | "hired"
    | "withdrawn";
  created_at: Date;
  updated_at: Date;
}

const ApplicationSchema = new Schema<ApplicationDoc>(
  {
    job_id: { type: String, required: true, index: true },
    seeker_id: { type: String, required: true, index: true },
    cover_message: { type: String, default: null },
    cv_url: { type: String, default: null },
    status: {
      type: String,
      enum: ["applied", "viewed", "shortlisted", "interview", "rejected", "hired", "withdrawn"],
      default: "applied",
    },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

// Mirrors the SQLite UNIQUE(job_id, seeker_id) constraint — a seeker can
// only apply to a given job once. Duplicate-key errors on this index are
// what the apply route catches to return a friendly "already applied".
ApplicationSchema.index({ job_id: 1, seeker_id: 1 }, { unique: true });

const Application =
  (models.Application as mongoose.Model<ApplicationDoc>) ||
  model<ApplicationDoc>("Application", ApplicationSchema);
export default Application;
