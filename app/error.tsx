"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

// Catches uncaught rendering errors anywhere under the root layout (any
// page/route that doesn't have its own closer error.tsx). Navbar/Footer
// stay mounted since only this segment's content is replaced.
export default function ErrorBoundary({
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
    <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
      <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
      <p className="text-sm text-neutral-600 mb-6 max-w-sm">
        We hit an unexpected error loading this page. It has been reported
        and we&apos;ll take a look.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="px-4 py-2 rounded-md bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-800"
      >
        Try again
      </button>
    </div>
  );
}
