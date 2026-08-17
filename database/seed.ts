/**
 * Development seed data — clearly demo data, not real listings.
 * Run with: npm run seed
 *
 * Coordinates are real Khulna, Bangladesh locations spread out enough that
 * the 100m/500m/1km radius tiers each return different result sets, so the
 * core nearby-search experience is testable end to end.
 */
import bcrypt from "bcryptjs";
import { connectDB } from "../lib/db";
import { User, JobSeekerProfile, EmployerProfile, Category, Job } from "../lib/models";

const DEMO_PASSWORD = "Demo1234!";

async function upsertUser(
  name: string,
  email: string,
  role: "seeker" | "employer" | "admin"
) {
  const existing = await User.findOne({ email }).select("_id").lean();
  if (existing) return String(existing._id);

  const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);
  const user = await User.create({
    name,
    email,
    phone: "01700000000",
    password_hash: hash,
    role,
    // Seed accounts are for local demo/testing — skip the email-verify
    // gate so applying/posting works immediately without console-log
    // hunting for a verification link.
    email_verified: true,
  });
  const id = String(user._id);

  if (role === "seeker") {
    await JobSeekerProfile.create({ user_id: id });
  } else if (role === "employer") {
    await EmployerProfile.create({ user_id: id, business_name: name, verified: true });
  }
  // Admins don't get a seeker/employer profile row — they're not posting
  // or applying to jobs, just reviewing reports at /admin/reports.
  return id;
}

// Central Khulna reference point (Shib Bari Circle area) — jobs are seeded
// as small offsets from here so 100m/500m/1km radius filters each behave
// differently in the demo.
const CENTER = { lat: 22.8158, lng: 89.5657 };

function offset(lat: number, lng: number, meters: number, bearingDeg: number) {
  const R = 6371000;
  const br = (bearingDeg * Math.PI) / 180;
  const lat1 = (lat * Math.PI) / 180;
  const lng1 = (lng * Math.PI) / 180;
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(meters / R) +
      Math.cos(lat1) * Math.sin(meters / R) * Math.cos(br)
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(br) * Math.sin(meters / R) * Math.cos(lat1),
      Math.cos(meters / R) - Math.sin(lat1) * Math.sin(lat2)
    );
  return { lat: (lat2 * 180) / Math.PI, lng: (lng2 * 180) / Math.PI };
}

const JOBS = [
  { title: "Salesman", business: "ABC Fashion House", type: "full-time", min: 12000, max: 15000, meters: 82, bearing: 40 },
  { title: "Cashier", business: "Local Mart", type: "full-time", min: 10000, max: 13000, meters: 140, bearing: 110 },
  { title: "Restaurant Helper", business: "XYZ Restaurant", type: "part-time", min: 8000, max: 10000, meters: 320, bearing: 200 },
  { title: "Graphic Designer", business: "Pixel Studio Khulna", type: "freelance", min: 15000, max: 25000, meters: 480, bearing: 300 },
  { title: "Office Assistant", business: "Khulna Trading Co.", type: "full-time", min: 13000, max: 16000, meters: 650, bearing: 15 },
  { title: "Delivery Rider", business: "QuickShip BD", type: "part-time", min: 9000, max: 14000, meters: 900, bearing: 260 },
  { title: "Security Guard", business: "Sundarban Plaza", type: "full-time", min: 11000, max: 13000, meters: 1400, bearing: 170 },
  { title: "Teacher (English)", business: "Bright Future Coaching", type: "part-time", min: 10000, max: 18000, meters: 3200, bearing: 90 },
];

async function run() {
  console.log("Connecting to MongoDB…");
  await connectDB();

  console.log("Seeding Near Me demo data (Khulna, Bangladesh)…");

  const categories = [
    "Sales", "Retail", "Restaurant", "Delivery", "Driver", "Office Assistant",
    "Customer Service", "Marketing", "Design", "Development", "Teaching",
    "Healthcare", "Security", "Cleaning", "Construction", "Factory",
    "Part-time", "Internship", "Freelance", "Other",
  ];
  for (const c of categories) {
    await Category.updateOne({ name: c }, { $setOnInsert: { name: c } }, { upsert: true });
  }

  const seeker1 = await upsertUser("Rafiul Islam", "seeker.demo@nearme.test", "seeker");
  await upsertUser("Nusrat Jahan", "seeker2.demo@nearme.test", "seeker");
  await upsertUser("Admin", "admin.demo@nearme.test", "admin");

  const employerIds: string[] = [];
  for (const j of JOBS) {
    const email = `${j.business.toLowerCase().replace(/[^a-z0-9]+/g, "-")}@nearme.test`;
    employerIds.push(await upsertUser(j.business, email, "employer"));
  }

  let seededCount = 0;
  for (let i = 0; i < JOBS.length; i++) {
    const j = JOBS[i];
    const pos = offset(CENTER.lat, CENTER.lng, j.meters, j.bearing);
    const existing = await Job.findOne({ title: j.title, employer_id: employerIds[i] })
      .select("_id")
      .lean();
    if (existing) continue;
    await Job.create({
      employer_id: employerIds[i],
      title: j.title,
      description: `[DEMO DATA] We're looking for a reliable ${j.title.toLowerCase()} to join our team in Khulna. Apply if you're punctual, friendly, and ready to start soon.`,
      job_type: j.type,
      salary_min: j.min,
      salary_max: j.max,
      salary_type: "monthly",
      address: "Near Shib Bari Circle, Khulna",
      city: "Khulna",
      lat: pos.lat,
      lng: pos.lng,
      status: "active",
    });
    seededCount++;
  }

  console.log(`Seeded ${seededCount} new job(s) around Khulna (${JOBS.length} total in demo set).`);
  console.log(`Demo seeker login: seeker.demo@nearme.test / ${DEMO_PASSWORD}`);
  console.log(`Demo admin login: admin.demo@nearme.test / ${DEMO_PASSWORD}`);
  console.log(`Demo seeker's current-location test point: ${CENTER.lat}, ${CENTER.lng}`);
  void seeker1;

  process.exit(0);
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
