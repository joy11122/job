import { z } from "zod";

// Basic Bangladesh mobile number check: 11 digits starting 01[3-9], with or
// without a +880 prefix.
const bdPhone = /^(?:\+?880|0)1[3-9]\d{8}$/;

// Mongo ObjectId, 24 hex chars. Category._id (see lib/models/Category.ts)
// is one of these — not a number. categoryId fields below used to be
// `z.number()`, a leftover from the pre-Mongo (SQLite, integer PK) schema
// that silently broke category filtering after the migration: any real
// category id would fail validation before it ever reached the query.
export const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid category");

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z
    .string()
    .regex(bdPhone, "Enter a valid Bangladesh phone number")
    .optional()
    .or(z.literal("")),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["seeker", "employer"]),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const reportSchema = z.object({
  reason: z.enum(["scam", "fake", "misleading", "expired", "spam", "other"]),
  details: z.string().max(500).optional(),
});

export const jobCreateSchema = z.object({
  title: z.string().min(3).max(150),
  categoryId: objectIdString.optional(),
  description: z.string().min(10),
  responsibilities: z.string().optional(),
  requirements: z.string().optional(),
  salaryMin: z.number().int().nonnegative().optional(),
  salaryMax: z.number().int().nonnegative().optional(),
  salaryType: z.enum(["hourly", "daily", "monthly", "fixed"]).optional(),
  jobType: z.enum(["full-time", "part-time", "internship", "freelance"]),
  experienceRequired: z.string().optional(),
  workingHours: z.string().optional(),
  vacancies: z.number().int().positive().default(1),
  applicationDeadline: z.string().optional(),
  contactPhone: z.string().regex(bdPhone).optional().or(z.literal("")),
  contactEmail: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
  city: z.string().min(2).max(50),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const applySchema = z.object({
  coverMessage: z.string().max(2000).optional(),
});

export const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().positive().max(50000).default(100),
  categoryId: objectIdString.optional(),
  jobType: z.enum(["full-time", "part-time", "internship", "freelance"]).optional(),
  city: z.string().optional(),
  q: z.string().optional(),
  sort: z
    .enum(["nearest", "newest", "salary_asc", "salary_desc"])
    .default("nearest"),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(50).default(20),
});
