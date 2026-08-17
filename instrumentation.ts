import * as Sentry from "@sentry/nextjs";

// Server + Edge error monitoring. No-ops (and logs one warning) until
// NEXT_PUBLIC_SENTRY_DSN is set, so local dev and builds work without a
// Sentry account — same opt-in pattern as this project's other optional
// integrations (Resend, Twilio, Upstash — see .env.example).
export async function register() {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[sentry] NEXT_PUBLIC_SENTRY_DSN is not set — server error monitoring is disabled."
      );
    }
    return;
  }

  const options: Sentry.NodeOptions = {
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: 0.1,
  };

  if (process.env.NEXT_RUNTIME === "nodejs") {
    Sentry.init(options);
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    Sentry.init(options);
  }
}

// Reports uncaught server-side exceptions (Server Components, Route
// Handlers, Server Actions, middleware) to Sentry. Safe to export
// unconditionally — it's a no-op if Sentry was never initialized above.
export const onRequestError = Sentry.captureRequestError;
