import mongoose, { Schema, model, models } from "mongoose";

export interface EmployerProfileDoc {
  _id: mongoose.Types.ObjectId;
  user_id: string;
  business_name: string;
  description?: string | null;
  industry?: string | null;
  website?: string | null;
  logo_url?: string | null;
  business_lat?: number | null;
  business_lng?: number | null;
  verified: boolean;
  phone?: string | null;
  otp_hash?: string | null;
  otp_expires?: Date | null;
  otp_attempts?: number;
  otp_last_sent_at?: Date | null;
  updated_at: Date;
}

const EmployerProfileSchema = new Schema<EmployerProfileDoc>(
  {
    user_id: { type: String, required: true, unique: true },
    business_name: { type: String, required: true },
    description: { type: String, default: null },
    industry: { type: String, default: null },
    website: { type: String, default: null },
    logo_url: { type: String, default: null },
    business_lat: { type: Number, default: null },
    business_lng: { type: Number, default: null },
    verified: { type: Boolean, default: false },
    // Phone-OTP verification for the "verified employer" badge. The phone
    // here is deliberately separate from User.phone — it's the specific
    // business line being vouched for, not necessarily the number they
    // logged in with. Same hash-only-storage + select:false pattern as
    // the email-verify/reset tokens on User.
    phone: { type: String, default: null },
    otp_hash: { type: String, default: null, select: false },
    otp_expires: { type: Date, default: null, select: false },
    otp_attempts: { type: Number, default: 0, select: false },
    otp_last_sent_at: { type: Date, default: null, select: false },
  },
  { timestamps: { createdAt: false, updatedAt: "updated_at" } }
);

const EmployerProfile =
  (models.EmployerProfile as mongoose.Model<EmployerProfileDoc>) ||
  model<EmployerProfileDoc>("EmployerProfile", EmployerProfileSchema);
export default EmployerProfile;
