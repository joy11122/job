import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Category } from "@/lib/models";

// GET /api/categories — full list, alphabetical. Small, mostly-static
// collection (see database/seed.ts), so no pagination.
export async function GET() {
  await connectDB();
  const categories = await Category.find().sort({ name: 1 }).select("_id name").lean();
  return NextResponse.json({
    categories: categories.map((c) => ({ id: String(c._id), name: c.name })),
  });
}
