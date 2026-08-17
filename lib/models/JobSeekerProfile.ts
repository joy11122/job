import mongoose, { Schema, model, models } from "mongoose";

export interface CvEducationEntry {
  school: string;
  degree: string;
  start: string; // free-text, e.g. "2019" or "Jan 2019"
  end: string; // e.g. "2023" or "Present"
}

export interface CvExperienceEntry {
  company: string;
  title: string;
  start: string;
  end: string;
  description: string;
}

export interface CvData {
  full_name: string;
  email: string;
  phone: string;
  summary: string;
  skills: string; // comma separated
  education: CvEducationEntry[];
  experience: CvExperienceEntry[];
}

export interface JobSeekerProfileDoc {
  _id: mongoose.Types.ObjectId;
  user_id: string;
  bio?: string | null;
  skills?: string | null;
  experience?: string | null;
  education?: string | null;
  expected_salary?: number | null;
  preferred_categories?: string | null;
  availability?: string | null;
  cv_url?: string | null;
  cv_docx_url?: string | null;
  cv_data?: CvData | null;
  photo_url?: string | null;
  current_lat?: number | null;
  current_lng?: number | null;
  updated_at: Date;
}

const CvEducationSchema = new Schema<CvEducationEntry>(
  {
    school: { type: String, default: "" },
    degree: { type: String, default: "" },
    start: { type: String, default: "" },
    end: { type: String, default: "" },
  },
  { _id: false }
);

const CvExperienceSchema = new Schema<CvExperienceEntry>(
  {
    company: { type: String, default: "" },
    title: { type: String, default: "" },
    start: { type: String, default: "" },
    end: { type: String, default: "" },
    description: { type: String, default: "" },
  },
  { _id: false }
);

const CvDataSchema = new Schema<CvData>(
  {
    full_name: { type: String, default: "" },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    summary: { type: String, default: "" },
    skills: { type: String, default: "" },
    education: { type: [CvEducationSchema], default: [] },
    experience: { type: [CvExperienceSchema], default: [] },
  },
  { _id: false }
);

const JobSeekerProfileSchema = new Schema<JobSeekerProfileDoc>(
  {
    user_id: { type: String, required: true, unique: true },
    bio: { type: String, default: null },
    skills: { type: String, default: null },
    experience: { type: String, default: null },
    education: { type: String, default: null },
    expected_salary: { type: Number, default: null },
    preferred_categories: { type: String, default: null },
    availability: { type: String, default: null },
    cv_url: { type: String, default: null },
    // Set alongside cv_url whenever the CV builder generates a CV (see
    // app/api/cv/builder/route.ts) — a .docx sibling of the same content,
    // for seekers who want an editable download instead of / alongside
    // the PDF. Untouched (stays whatever it was, usually null) when a
    // seeker instead uploads their own file via FileUploadField.
    cv_docx_url: { type: String, default: null },
    // Structured form data behind the CV builder — kept so re-opening the
    // builder pre-fills with what was last generated, and so regenerating
    // doesn't require re-typing everything.
    cv_data: { type: CvDataSchema, default: null },
    photo_url: { type: String, default: null },
    current_lat: { type: Number, default: null },
    current_lng: { type: Number, default: null },
  },
  { timestamps: { createdAt: false, updatedAt: "updated_at" } }
);

const JobSeekerProfile =
  (models.JobSeekerProfile as mongoose.Model<JobSeekerProfileDoc>) ||
  model<JobSeekerProfileDoc>("JobSeekerProfile", JobSeekerProfileSchema);
export default JobSeekerProfile;
