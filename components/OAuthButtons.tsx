export default function OAuthButtons() {
  return (
    <div className="mb-6">
      <div className="flex flex-col gap-3">
        <a
          href="/api/auth/google"
          className="flex items-center justify-center gap-3 w-full py-3 rounded-full border text-sm font-medium hover:bg-neutral-50"
          style={{ borderColor: "var(--line)" }}
        >
          <GoogleIcon />
          Continue with Google
        </a>
        <a
          href="/api/auth/facebook"
          className="flex items-center justify-center gap-3 w-full py-3 rounded-full text-sm font-medium text-white"
          style={{ background: "#1877F2" }}
        >
          <FacebookIcon />
          Continue with Facebook
        </a>
      </div>

      <div className="flex items-center gap-3 mt-6">
        <div className="h-px flex-1" style={{ background: "var(--line)" }} />
        <span className="text-xs text-neutral-500 whitespace-nowrap">Or continue with email</span>
        <div className="h-px flex-1" style={{ background: "var(--line)" }} />
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84c-.21 1.13-.85 2.09-1.8 2.73v2.27h2.92c1.71-1.57 2.68-3.88 2.68-6.64z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.27c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.34C2.44 15.98 5.48 18 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.7c-.18-.54-.28-1.11-.28-1.7s.1-1.16.28-1.7V4.96H.96A8.996 8.996 0 000 9c0 1.45.35 2.83.96 4.04l3.01-2.34z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.59-2.59C13.46.89 11.43 0 9 0 5.48 0 2.44 2.02.96 4.96l3.01 2.34C4.68 5.16 6.66 3.58 9 3.58z"
      />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="white" aria-hidden>
      <path d="M18 9a9 9 0 10-10.4 8.89v-6.29H5.31V9h2.29V7.02c0-2.26 1.35-3.51 3.41-3.51.99 0 2.02.18 2.02.18v2.22h-1.14c-1.12 0-1.47.7-1.47 1.41V9h2.5l-.4 2.6h-2.1v6.29A9 9 0 0018 9z" />
    </svg>
  );
}
