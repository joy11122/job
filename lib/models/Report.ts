import mongoose, { Schema, model, models } from "mongoose";

export type ReportReason = "scam" | "fake" | "misleading" | "expired" | "spam" | "other";

export interface ReportDoc {
  _id: mongoose.Types.ObjectId;
  job_id: string;
  reporter_id: string;
  reason: ReportReason;
  details?: string | null;
  status: "open" | "reviewed" | "dismissed";
  created_at: Date;
}

const ReportSchema = new Schema<ReportDoc>(
  {
    job_id: { type: String, required: true },
    reporter_id: { type: String, required: true },
    reason: {
      type: String,
      enum: ["scam", "fake", "misleading", "expired", "spam", "other"],
      required: true,
    },
    details: { type: String, default: null },
    status: { type: String, enum: ["open", "reviewed", "dismissed"], default: "open" },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false } }
);

// One report per (job, reporter) — resubmitting shouldn't let someone
// inflate a job's report count on their own.
ReportSchema.index({ job_id: 1, reporter_id: 1 }, { unique: true });
// Admin moderation queue: open reports, newest first.
ReportSchema.index({ status: 1, created_at: -1 });

const Report =
  (models.Report as mongoose.Model<ReportDoc>) || model<ReportDoc>("Report", ReportSchema);
export default Report;
