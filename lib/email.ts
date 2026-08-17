// Transactional email via Resend's plain HTTP API — deliberately just
// `fetch`, not the @resend/node SDK, so this doesn't add a new dependency
// for one endpoint call. Swap providers by rewriting sendEmail(); nothing
// else in the app should import fetch/Resend directly.
//
// Set RESEND_API_KEY (and optionally EMAIL_FROM) in .env.local to send for
// real. Get a key at https://resend.com/api-keys — the free tier is fine
// for this. Until then, sendEmail() logs the email (including the link) to
// the server console so verification/reset flows are still testable
// end-to-end in local dev without any email account.

const RESEND_API_URL = "https://api.resend.com/emails";

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail({ to, subject, html, text }: SendEmailParams): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "Near Me <onboarding@resend.dev>";

  if (!apiKey) {
    console.log(
      `\n📧 [dev email — set RESEND_API_KEY to send for real]\nTo: ${to}\nSubject: ${subject}\n\n${text ?? html.replace(/<[^>]+>/g, "")}\n`
    );
    return;
  }

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, html, text }),
  });

  if (!res.ok) {
    // Callers deliberately don't let a failed send break the request that
    // triggered it (e.g. registration should still succeed) — so we log
    // loudly here instead of throwing, and the caller decides separately
    // whether to surface anything to the user.
    console.error(`Resend API error (${res.status}): ${await res.text()}`);
  }
}

export function verificationEmailHtml(name: string, verifyUrl: string): string {
  return `
    <div style="font-family: -apple-system, Helvetica, Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #142420;">
      <h2 style="margin-bottom: 4px;">Verify your email</h2>
      <p>Hi ${escapeHtml(name)},</p>
      <p>Thanks for signing up for Near Me. Confirm your email address to activate your account:</p>
      <p style="margin: 24px 0;">
        <a href="${verifyUrl}" style="background:#2f6f4e;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block;font-weight:600;">
          Verify email
        </a>
      </p>
      <p style="color:#666;font-size:13px;">Or paste this link into your browser:<br />${verifyUrl}</p>
      <p style="color:#666;font-size:13px;">This link expires in 24 hours. If you didn't create this account, you can safely ignore this email.</p>
    </div>
  `;
}

export function passwordResetEmailHtml(name: string, resetUrl: string): string {
  return `
    <div style="font-family: -apple-system, Helvetica, Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #142420;">
      <h2 style="margin-bottom: 4px;">Reset your password</h2>
      <p>Hi ${escapeHtml(name)},</p>
      <p>We got a request to reset the password on your Near Me account. Click below to choose a new one:</p>
      <p style="margin: 24px 0;">
        <a href="${resetUrl}" style="background:#2f6f4e;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;display:inline-block;font-weight:600;">
          Reset password
        </a>
      </p>
      <p style="color:#666;font-size:13px;">Or paste this link into your browser:<br />${resetUrl}</p>
      <p style="color:#666;font-size:13px;">This link expires in 1 hour. If you didn't request this, you can safely ignore this email — your password won't change.</p>
    </div>
  `;
}

function escapeHtml(s: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return s.replace(/[&<>"']/g, (c) => map[c]);
}
