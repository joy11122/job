import type { NextConfig } from "next";
import { networkInterfaces } from "os";
import { withSentryConfig } from "@sentry/nextjs";

// Next.js 16 blocks cross-origin requests to dev-only assets/endpoints by
// default (a security feature). When you open the dev server from a phone
// on the same Wi-Fi — e.g. http://192.168.1.23:3000 — that origin isn't
// "localhost", so Next.js silently blocks the JS bundle. The page shell
// still renders (server-rendered HTML), but React never hydrates, so every
// client-side thing on that page — the "Use my location" button, the
// login/signup form submit handlers, the mobile menu — looks present but
// does nothing when tapped. Desktop works because it's usually opened via
// localhost, which is always allowed.
//
// This auto-detects your machine's LAN IP(s) so phones on the same network
// are allowed without you having to hardcode an IP that changes between
// networks. If you use a fixed IP or a tool like ngrok/Tailscale, add that
// origin to the array too.
function localNetworkOrigins(): string[] {
  const origins: string[] = [];
  for (const addrs of Object.values(networkInterfaces())) {
    for (const addr of addrs ?? []) {
      if (addr.family === "IPv4" && !addr.internal) {
        // Include both forms — docs use bare hostnames, but full
        // "scheme://host:port" origins are also matched in practice, and
        // dev may run on http or https (see `npm run dev:mobile`).
        origins.push(addr.address, `http://${addr.address}:3000`, `https://${addr.address}:3000`);
      }
    }
  }
  return origins;
}

const nextConfig: NextConfig = {
  allowedDevOrigins: localNetworkOrigins(),
};

// Wraps the config to upload source maps and inject the Sentry client hooks.
// Safe to leave on even without a Sentry project connected: with no
// SENTRY_AUTH_TOKEN set, the source-map upload step is skipped (a warning is
// logged during build) and the app builds/runs normally — same
// fail-open pattern as this project's other optional integrations (see
// .env.example). Set NEXT_PUBLIC_SENTRY_DSN, SENTRY_ORG, SENTRY_PROJECT, and
// SENTRY_AUTH_TOKEN to turn on real error monitoring.
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: true,
  widenClientFileUpload: true,
});
