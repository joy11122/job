export default function PrivacyPage() {
  return (
    <div className="max-w-2xl mx-auto px-6 py-8 prose">
      <h1 className="text-2xl font-semibold mb-4">Privacy policy</h1>
      <div className="space-y-6 text-neutral-700 text-sm leading-relaxed">
        <section>
          <h2 className="text-base font-semibold mb-1.5">Location</h2>
          <p>
            Near Me uses your device&rsquo;s location only to find jobs near
            you. Your exact current location is never shown publicly or
            shared with employers — it stays on your device and in the
            request used to run the nearby search. A business or job&rsquo;s
            location is shown publicly, since it&rsquo;s part of the job
            listing and is how nearby search works for everyone. You can
            revoke location access at any time from your browser&rsquo;s site
            settings, and can still search manually by entering a location if
            you&rsquo;d rather not share your current position.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold mb-1.5">Account data</h2>
          <p>
            We store what you give us when you register or complete your
            profile: name, email, phone number, and — depending on your role
            — a resume/CV, profile photo, business name, or business logo.
            Passwords are hashed with bcrypt and never stored in plain text.
            If you sign in with Google or Facebook, we store the profile
            information that provider shares with us (name, email, avatar) —
            we never see or store your Google/Facebook password.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold mb-1.5">
            Sessions and cookies
          </h2>
          <p>
            We use a single httpOnly session cookie to keep you signed in.
            It isn&rsquo;t used for advertising or cross-site tracking, and
            we don&rsquo;t use third-party analytics or ad cookies.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold mb-1.5">
            Third-party services
          </h2>
          <p>
            Some features are handled by outside services acting on our
            behalf, and only receive what they need to do their job:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Object storage (Supabase Storage) — CVs, profile photos, and logos you upload.</li>
            <li>Resend — sends verification and password-reset emails.</li>
            <li>Twilio — sends the one-time SMS code for employer phone verification.</li>
            <li>Upstash — short-lived counters used only to rate-limit abusive requests (login attempts, uploads, etc.), not tied to your identity beyond a temporary key.</li>
            <li>Google / Facebook — only involved if you choose &ldquo;Continue with Google/Facebook&rdquo; to sign in.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-semibold mb-1.5">
            What employers and seekers see about each other
          </h2>
          <p>
            When you apply to a job, the employer can see your profile,
            resume/CV (if uploaded), and application note. Employers cannot
            see your account email or phone number unless you choose to
            include it in your application or profile. Seekers can see an
            employer&rsquo;s business name, logo, and listed job details.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold mb-1.5">
            Reports and moderation
          </h2>
          <p>
            If you report a listing, we record the reason, any details you
            add, and which listing it was — this is visible to admins
            reviewing the report, not to other users or the listing&rsquo;s
            employer.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold mb-1.5">Data retention</h2>
          <p>
            We keep account and listing data for as long as your account is
            active. You can ask us to delete your account and associated
            data at any time by contacting us through the details below.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold mb-1.5">Your choices</h2>
          <p>
            We don&rsquo;t sell your data to third parties. You can update
            or remove your profile information, revoke browser location
            permission, and unlink an OAuth sign-in method at any time from
            your account settings.
          </p>
        </section>
      </div>
    </div>
  );
}
