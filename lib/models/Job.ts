import mongoose, { Schema, model, models } from "mongoose";

export interface JobDoc {
  _id: mongoose.Types.ObjectId;
  employer_id: string;
  title: string;
  category_id?: string | null;
  description: string;
  responsibilities?: string | null;
  requirements?: string | null;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_type?: string | null;
  job_type?: string | null;
  experience_required?: string | null;
  working_hours?: string | null;
  vacancies: number;
  application_deadline?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  address?: string | null;
  city?: string | null;
  lat: number;
  lng: number;
  status: "draft" | "active" | "paused" | "closed" | "expired";
  views: number;
  report_count: number;
  flagged: boolean;
  created_at: Date;
  updated_at: Date;
}

const JobSchema = new Schema<JobDoc>(
  {
    employer_id: { type: String, required: true },
    title: { type: String, required: true },
    category_id: { type: String, default: null },
    description: { type: String, required: true },
    responsibilities: { type: String, default: null },
    requirements: { type: String, default: null },
    salary_min: { type: Number, default: null },
    salary_max: { type: Number, default: null },
    salary_type: { type: String, default: null },
    job_type: { type: String, default: null },
    experience_required: { type: String, default: null },
    working_hours: { type: String, default: null },
    vacancies: { type: Number, default: 1 },
    application_deadline: { type: String, default: null },
    contact_phone: { type: String, default: null },
    contact_email: { type: String, default: null },
    address: { type: String, default: null },
    city: { type: String, default: null, index: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    status: {
      type: String,
      enum: ["draft", "active", "paused", "closed", "expired"],
      default: "active",
    },
    views: { type: Number, default: 0 },
    // Set by POST /api/jobs/[id]/report. flagged auto-flips true once
    // report_count crosses a threshold (see that route) and pulls the job
    // out of public search/browse while a human reviews it — the listing
    // itself isn't deleted, so it's not something one bad-faith reporter
    // can abuse to take down a competitor with a single click.
    report_count: { type: Number, default: 0 },
    flagged: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

// The nearby-search query (see lib/geo.ts) always filters status="active"
// first, then range-filters lat/lng inside a bounding box. A compound index
// with the equality field first lets Mongo use a single index for the whole
// filter instead of intersecting three separate single-field indexes (or
// falling back to a full collection scan as job volume grows).
JobSchema.index({ status: 1, lat: 1, lng: 1 });

// Employer's own job list / dashboard queries filter by employer_id and
// sort/filter by status - covers "my active jobs", "my draft jobs", etc.
JobSchema.index({ employer_id: 1, status: 1 });

const Job = (models.Job as mongoose.Model<JobDoc>) || model<JobDoc>("Job", JobSchema);
export default Job;
