"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

// Catches errors thrown by the root layout itself (Navbar, Footer,
// SessionProvider, etc). Rare in practice — app/error.tsx below catches
// almost everything else — but without this file a crash here shows the
// browser's raw error screen instead of something reportable. Must define
// its own <html>/<body> since it replaces the root layout when active.
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-full flex items-center justify-center bg-neutral-50 text-neutral-900 font-sans p-6">
        <div className="text-center max-w-sm">
          <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
          <p className="text-sm text-neutral-600 mb-6">
            We hit an unexpected error. It has been reported and we&apos;ll
            take a look.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className="px-4 py-2 rounded-md bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
