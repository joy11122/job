import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { JobSeekerProfile, EmployerProfile } from "@/lib/models";
import { getSession } from "@/lib/auth";
import { isStorageConfigured, uploadFile, deleteFileByUrl } from "@/lib/storage";
import { rateLimit, rateLimitResponse, uploadLimiter } from "@/lib/ratelimit";

type UploadType = "cv" | "photo" | "logo";

const RULES: Record<
  UploadType,
  { role: "seeker" | "employer"; maxBytes: number; mimeToExt: Record<string, string> }
> = {
  cv: {
    role: "seeker",
    maxBytes: 5 * 1024 * 1024,
    mimeToExt: {
      "application/pdf": "pdf",
      "application/msword": "doc",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    },
  },
  photo: {
    role: "seeker",
    maxBytes: 3 * 1024 * 1024,
    mimeToExt: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" },
  },
  logo: {
    role: "employer",
    maxBytes: 3 * 1024 * 1024,
    mimeToExt: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" },
  },
};

const FIELD_BY_TYPE: Record<UploadType, string> = {
  cv: "cv_url",
  photo: "photo_url",
  logo: "logo_url",
};

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  if (!isStorageConfigured()) {
    return NextResponse.json(
      { error: "File uploads aren't configured on this server yet." },
      { status: 503 }
    );
  }

  const rl = await rateLimit(uploadLimiter, `upload:user:${session.userId}`);
  if (!rl.success) return rateLimitResponse(rl.reset);

  const form = await req.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Expected multipart form data" }, { status: 400 });
  }

  const type = form.get("type");
  if (typeof type !== "string" || !(type in RULES)) {
    return NextResponse.json({ error: "Invalid upload type" }, { status: 400 });
  }
  const rules = RULES[type as UploadType];

  if (session.role !== rules.role) {
    return NextResponse.json(
      { error: `Only ${rules.role} accounts can upload a ${type}` },
      { status: 403 }
    );
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "File is empty" }, { status: 400 });
  }
  if (file.size > rules.maxBytes) {
    return NextResponse.json(
      { error: `File is too large — max ${Math.round(rules.maxBytes / 1024 / 1024)}MB` },
      { status: 400 }
    );
  }
  const extension = rules.mimeToExt[file.type];
  if (!extension) {
    return NextResponse.json(
      {
        error:
          type === "cv"
            ? "Please upload a PDF or Word document"
            : "Please upload a JPEG, PNG, or WebP image",
      },
      { status: 400 }
    );
  }

  await connectDB();

  const field = FIELD_BY_TYPE[type as UploadType];
  // Not using a `Model = seeker ? A : B` union variable here — Mongoose
  // can't resolve overloaded calls (findOne/updateOne) on a union of two
  // differently-typed Models, so each branch calls its own concrete model
  // directly instead.
  const existing =
    session.role === "seeker"
      ? await JobSeekerProfile.findOne({ user_id: session.userId })
          .select(field)
          .lean<Record<string, string | null>>()
      : await EmployerProfile.findOne({ user_id: session.userId })
          .select(field)
          .lean<Record<string, string | null>>();
  if (!existing) {
    return NextResponse.json({ error: "Complete your profile first" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let url: string;
  try {
    url = await uploadFile({ buffer, contentType: file.type, keyPrefix: type, extension });
  } catch (err) {
    console.error("Upload failed:", err);
    return NextResponse.json({ error: "Upload failed. Try again shortly." }, { status: 502 });
  }

  if (session.role === "seeker") {
    await JobSeekerProfile.updateOne({ user_id: session.userId }, { $set: { [field]: url } });
  } else {
    await EmployerProfile.updateOne({ user_id: session.userId }, { $set: { [field]: url } });
  }

  // Best-effort cleanup of whatever this replaced, after the new one is
  // safely saved — never block/fail the response on this.
  const oldUrl = existing[field];
  if (oldUrl) deleteFileByUrl(oldUrl).catch(() => {});

  return NextResponse.json({ url });
}
