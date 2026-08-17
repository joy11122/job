import mongoose, { Schema, model, models } from "mongoose";

export interface UserDoc {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone?: string | null;
  password_hash?: string | null;
  google_id?: string | null;
  facebook_id?: string | null;
  avatar_url?: string | null;
  role: "seeker" | "employer" | "admin";
  status: "active" | "disabled";
  email_verified: boolean;
  email_verify_token_hash?: string | null;
  email_verify_token_expires?: Date | null;
  email_verify_last_sent_at?: Date | null;
  reset_token_hash?: string | null;
  reset_token_expires?: Date | null;
  reset_last_sent_at?: Date | null;
  created_at: Date;
  updated_at: Date;
}

const UserSchema = new Schema<UserDoc>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: null },
    // Optional because Google/Facebook sign-ups never set a password.
    password_hash: { type: String, default: null },
    google_id: { type: String, default: null, unique: true, sparse: true },
    facebook_id: { type: String, default: null, unique: true, sparse: true },
    avatar_url: { type: String, default: null },
    role: { type: String, enum: ["seeker", "employer", "admin"], required: true },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
    // Email/password sign-ups start unverified and confirm via a mailed
    // link (see lib/email.ts + app/api/auth/verify). Google/Facebook
    // sign-ups are marked verified immediately since the provider already
    // confirmed the address. The token fields are `select: false` so a
    // stray `User.find().lean()` elsewhere in the app can't accidentally
    // leak a live token hash — routes that need it opt in with
    // `.select("+email_verify_token_hash ...")`.
    email_verified: { type: Boolean, default: false },
    email_verify_token_hash: { type: String, default: null, select: false },
    email_verify_token_expires: { type: Date, default: null, select: false },
    email_verify_last_sent_at: { type: Date, default: null, select: false },
    // Password reset — same shape/reasoning as the email-verify fields
    // above (hash only, never the raw token; select:false by default).
    reset_token_hash: { type: String, default: null, select: false },
    reset_token_expires: { type: Date, default: null, select: false },
    reset_last_sent_at: { type: Date, default: null, select: false },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

const User = (models.User as mongoose.Model<UserDoc>) || model<UserDoc>("User", UserSchema);
export default User;
