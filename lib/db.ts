import mongoose from "mongoose";

// MongoDB/Mongoose connection. Every query call site in this project goes
// through connectDB() (usually indirectly via the model files in
// lib/models/) before touching a model, so this is the only place that
// needs to change if the connection strategy ever changes.
//
// Set MONGODB_URI in .env.local, e.g.:
//   MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/near-me

const MONGODB_URI = process.env.MONGODB_URI;

declare global {
  var __nearMeMongoose:
    | { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null }
    | undefined;
}

// Reuse the connection across hot reloads / route invocations in dev and
// across serverless function invocations that share a warm container.
const cached = global.__nearMeMongoose ?? { conn: null, promise: null };
if (!global.__nearMeMongoose) {
  global.__nearMeMongoose = cached;
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn;

  if (!MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is not set. Copy .env.example to .env.local and set " +
        "MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/near-me"
    );
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}
