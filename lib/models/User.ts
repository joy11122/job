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

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: { type: String, default: null },

    // Optional because Google/Facebook sign-ups never set a password.
    password_hash: {
      type: String,
      default: null,
    },

    // OAuth provider IDs.
    // IMPORTANT: Do not use default: null here.
    google_id: {
      type: String,
      default: undefined,
    },

    facebook_id: {
      type: String,
      default: undefined,
    },

    avatar_url: {
      type: String,
      default: null,
    },

    role: {
      type: String,
      enum: ["seeker", "employer", "admin"],
      required: true,
    },

    status: {
      type: String,
      enum: ["active", "disabled"],
      default: "active",
    },

    // Email/password sign-ups start unverified.
    // Google/Facebook sign-ups are marked verified immediately.
    email_verified: {
      type: Boolean,
      default: false,
    },

    email_verify_token_hash: {
      type: String,
      default: null,
      select: false,
    },

    email_verify_token_expires: {
      type: Date,
      default: null,
      select: false,
    },

    email_verify_last_sent_at: {
      type: Date,
      default: null,
      select: false,
    },

    // Password reset fields.
    reset_token_hash: {
      type: String,
      default: null,
      select: false,
    },

    reset_token_expires: {
      type: Date,
      default: null,
      select: false,
    },

    reset_last_sent_at: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

// Google OAuth ID must be unique when it exists.
UserSchema.index(
  { google_id: 1 },
  {
    unique: true,
    partialFilterExpression: {
      google_id: { $type: "string" },
    },
  }
);

// Facebook OAuth ID must be unique when it exists.
UserSchema.index(
  { facebook_id: 1 },
  {
    unique: true,
    partialFilterExpression: {
      facebook_id: { $type: "string" },
    },
  }
);

const User =
  (models.User as mongoose.Model<UserDoc>) ||
  model<UserDoc>("User", UserSchema);

export default User;
