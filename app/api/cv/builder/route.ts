import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { JobSeekerProfile } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { isStorageConfigured, uploadFile, deleteFileByUrl } from "@/lib/storage";
import { generateCvPdf, generateCvDocx } from "@/lib/cvGenerator";
import { rateLimit, rateLimitResponse, uploadLimiter } from "@/lib/ratelimit";

const educationEntry = z.object({
  school: z.string().max(200).default(""),
  degree: z.string().max(200).default(""),
  start: z.string().max(50).default(""),
  end: z.string().max(50).default(""),
});

const experienceEntry = z.object({
  company: z.string().max(200).default(""),
  title: z.string().max(200).default(""),
  start: z.string().max(50).default(""),
  end: z.string().max(50).default(""),
  description: z.string().max(2000).default(""),
});

const cvDataSchema = z.object({
  full_name: z.string().min(1, "Full name is required").max(200),
  email: z.string().email().or(z.literal("")).default(""),
  phone: z.string().max(50).default(""),
  summary: z.string().max(2000).default(""),
  skills: z.string().max(1000).default(""),
  education: z.array(educationEntry).max(20).default([]),
  experience: z.array(experienceEntry).max(20).default([]),
});

// GET — return whatever CV builder data the seeker last saved, so the
// form can be pre-filled instead of starting blank every time.
export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "seeker") {
    return NextResponse.json({ error: "Sign in as a job seeker" }, { status: 401 });
  }
  await connectDB();
  const profile = await JobSeekerProfile.findOne({ user_id: session.userId })
    .select("cv_data cv_url cv_docx_url")
    .lean<{ cv_data: unknown; cv_url: string | null; cv_docx_url: string | null }>();

  return NextResponse.json({
    cv_data: profile?.cv_data ?? null,
    cv_url: profile?.cv_url ?? null,
    cv_docx_url: profile?.cv_docx_url ?? null,
  });
}

// POST — save the builder form, generate a fresh PDF + DOCX from it, and
// point cv_url/cv_docx_url at the new files (replacing whatever CV —
// generated or previously uploaded — was there before).
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "seeker") {
    return NextResponse.json({ error: "Sign in as a job seeker" }, { status: 401 });
  }

  if (!isStorageConfigured()) {
    return NextResponse.json(
      { error: "File storage isn't configured on this server yet." },
      { status: 503 }
    );
  }

  const rl = await rateLimit(uploadLimiter, `cv-builder:user:${session.userId}`);
  if (!rl.success) return rateLimitResponse(rl.reset);

  const body = await req.json().catch(() => null);
  const parsed = cvDataSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid CV data" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  await connectDB();
  const existing = await JobSeekerProfile.findOne({ user_id: session.userId })
    .select("cv_url cv_docx_url")
    .lean<{ cv_url: string | null; cv_docx_url: string | null }>();
  if (!existing) {
    return NextResponse.json({ error: "Complete your profile first" }, { status: 400 });
  }

  let pdfUrl: string;
  let docxUrl: string;
  try {
    const [pdfBuffer, docxBuffer] = await Promise.all([generateCvPdf(data), generateCvDocx(data)]);
    [pdfUrl, docxUrl] = await Promise.all([
      uploadFile({ buffer: pdfBuffer, contentType: "application/pdf", keyPrefix: "cv", extension: "pdf" }),
      uploadFile({
        buffer: docxBuffer,
        contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        keyPrefix: "cv",
        extension: "docx",
      }),
    ]);
  } catch (err) {
    console.error("CV generation/upload failed:", err);
    return NextResponse.json({ error: "Couldn't generate your CV. Try again shortly." }, { status: 502 });
  }

  await JobSeekerProfile.updateOne(
    { user_id: session.userId },
    { $set: { cv_data: data, cv_url: pdfUrl, cv_docx_url: docxUrl } }
  );

  // Best-effort cleanup of whichever files this replaced — never block the
  // response on it.
  if (existing.cv_url) deleteFileByUrl(existing.cv_url).catch(() => {});
  if (existing.cv_docx_url) deleteFileByUrl(existing.cv_docx_url).catch(() => {});

  return NextResponse.json({ cv_url: pdfUrl, cv_docx_url: docxUrl });
}
