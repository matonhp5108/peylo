import Link from "next/link";

export const metadata = {
  title: "Privacy Policy | Peylo",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-5 py-12 sm:px-8">
      <Link href="/" className="font-bold text-[var(--secondary)] hover:underline">
        Back to Peylo
      </Link>
      <h1 className="mt-8 text-4xl font-black text-[var(--text-bright)]">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Effective June 14, 2026
      </p>
      <div className="mt-8 space-y-7 leading-7 text-[var(--text-primary)]">
        <PrivacySection title="Information we collect">
          We collect account and profile details, authentication identifiers,
          learning answers, mastery and progress data, hearts, quests, streaks,
          friendships, and basic device and usage events.
        </PrivacySection>
        <PrivacySection title="How we use information">
          We use data to operate Peylo, personalize what to teach and review,
          maintain account security, measure product performance, prevent abuse,
          and communicate service changes.
        </PrivacySection>
        <PrivacySection title="Service providers">
          Peylo uses Supabase for authentication and data storage and may use
          PostHog for product analytics. These providers process data under their
          own terms and privacy commitments.
        </PrivacySection>
        <PrivacySection title="AI generation">
          Curriculum and question generation runs in background systems. User
          answers and private profile data are not required in generation prompts.
          The frontend serves validated questions stored in Peylo&apos;s database.
        </PrivacySection>
        <PrivacySection title="Retention and security">
          We retain information while needed to provide the service, meet legal
          obligations, and resolve disputes. We use access controls and row-level
          database policies, but no system can guarantee absolute security.
        </PrivacySection>
        <PrivacySection title="Your choices">
          You may request access, correction, or deletion of your personal
          information, subject to legal and operational requirements. Analytics
          choices may also be available through browser controls.
        </PrivacySection>
        <PrivacySection title="Changes">
          We may update this policy as the service changes. The effective date
          above identifies the latest version.
        </PrivacySection>
      </div>
    </main>
  );
}

function PrivacySection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="text-xl font-black text-[var(--text-bright)]">{title}</h2>
      <p className="mt-2">{children}</p>
    </section>
  );
}
