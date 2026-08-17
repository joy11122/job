import * as Sentry from "@sentry/nextjs";

// Browser error monitoring. Runs before hydration. No-ops until
// NEXT_PUBLIC_SENTRY_DSN is set (see .env.example) — same opt-in pattern as
// this project's other optional integrations.
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
    tracesSampleRate: 0.1,
    // Session replay is off by default (extra cost/quota on Sentry's free
    // tier). Flip these above 0 later if you want it.
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
  });
}

export function onRouterTransitionStart(url: string) {
  Sentry.addBreadcrumb({
    category: "navigation",
    message: `Navigating to ${url}`,
    level: "info",
  });
}
