export default function TermsPage() {
  return (
    <div className="max-w-2xl mx-auto px-6 py-8 prose">
      <h1 className="text-2xl font-semibold mb-1">Terms of Service</h1>
      <p className="text-sm text-neutral-500 mb-6">Last updated August 16, 2026</p>

      <div className="space-y-6 text-neutral-700 text-sm leading-relaxed">
        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">1. Agreement to these terms</h2>
          <p>
            By creating an account or using Near Me, you agree to these terms. If you don&apos;t
            agree, please don&apos;t use the service. We may update these terms as the product
            changes — significant changes will be reflected here with a new &quot;last
            updated&quot; date.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">2. Who can use Near Me</h2>
          <p>
            You must be at least 18 years old and able to form a binding contract to create an
            account. You&apos;re responsible for keeping your account credentials secure and for
            all activity that happens under your account.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">3. What Near Me is (and isn&apos;t)</h2>
          <p>
            Near Me is a listing platform that connects job seekers and local employers. We
            don&apos;t employ job seekers, and we&apos;re not a party to any employment
            relationship, offer, or agreement formed between a seeker and an employer through the
            platform. We don&apos;t verify every claim in a job posting or every applicant&apos;s
            qualifications, and we don&apos;t guarantee the accuracy, safety, or legality of any
            listing.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">4. Never pay to apply</h2>
          <p>
            Legitimate employers on Near Me never ask job seekers to pay a fee, deposit, or
            &quot;training cost&quot; to apply for or accept a position. If anyone asks you for
            money as part of an application, don&apos;t pay, and please report the listing so we
            can look into it.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">5. Job seeker responsibilities</h2>
          <p>
            You agree to provide accurate information in your profile and applications, and to
            use the information in job listings only for genuinely looking for work. Scraping,
            mass-applying with automated tools, or contacting employers outside the platform to
            harass them isn&apos;t allowed.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">6. Employer responsibilities</h2>
          <p>
            You&apos;re responsible for the accuracy of your job listings, including pay,
            location, and requirements, and for complying with applicable Bangladeshi labor law
            (including minimum wage, working hours, and non-discrimination rules) in any position
            you post. Listings must be for real, currently available positions — no fake postings
            to collect resumes or contact details, no discriminatory requirements unrelated to the
            job, and no charging applicants any fee. The &quot;verified&quot; badge reflects that
            an employer confirmed a business phone number by SMS — it isn&apos;t a background
            check or an endorsement of the business.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">7. Prohibited use</h2>
          <p>You agree not to:</p>
          <ul className="list-disc pl-5 space-y-1 mt-2">
            <li>Post false, fraudulent, or misleading listings or profile information</li>
            <li>Attempt to bypass rate limits, security controls, or account verification</li>
            <li>
              Access or attempt to access other users&apos; accounts, or scrape data from the
              platform
            </li>
            <li>Use the platform to send spam, phishing links, or unsolicited advertising</li>
            <li>Post content that&apos;s illegal, hateful, or infringes someone else&apos;s rights</li>
          </ul>
          <p className="mt-2">
            We may suspend or terminate accounts that violate these terms, remove listings, or
            take other steps to keep the platform safe.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">8. Reporting and moderation</h2>
          <p>
            You can report a listing you believe is fraudulent or otherwise violates these terms.
            We review reports and may remove listings or suspend accounts, but we don&apos;t
            guarantee a specific response time or outcome, and reporting a listing doesn&apos;t
            obligate us to take any particular action.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">9. Disputes between users</h2>
          <p>
            Any dispute, disagreement, or issue arising from an employment relationship, offer, or
            interaction between a job seeker and an employer is between those parties. Near Me
            isn&apos;t responsible for resolving employment disputes, wage disputes, or workplace
            issues that arise after a connection is made through the platform.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">10. No warranty</h2>
          <p>
            Near Me is provided &quot;as is,&quot; without warranties of any kind. We don&apos;t
            guarantee the platform will be uninterrupted, error-free, or that any job listing or
            applicant is legitimate, safe, or as described.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">11. Limitation of liability</h2>
          <p>
            To the fullest extent permitted by law, Near Me isn&apos;t liable for indirect,
            incidental, or consequential damages arising from your use of the platform, including
            losses connected to a job listing, application, or interaction with another user.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">12. Termination</h2>
          <p>
            You can stop using Near Me and close your account at any time. We may suspend or
            terminate an account that violates these terms or that we reasonably believe poses a
            risk to other users or the platform.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">13. Governing law</h2>
          <p>
            These terms are governed by the laws of Bangladesh, without regard to conflict-of-law
            principles.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-[var(--ink)] mb-1.5">14. Contact</h2>
          <p>
            Questions about these terms can be sent to the contact details on our{" "}
            <a href="/privacy" className="underline">
              privacy policy
            </a>{" "}
            page.
          </p>
        </section>
      </div>
    </div>
  );
}
