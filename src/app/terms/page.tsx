import Link from "next/link";

export const metadata = {
  title: "Terms of Service | Peylo",
};

export default function TermsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-5 py-12 sm:px-8">
      <Link href="/" className="font-bold text-[var(--secondary)] hover:underline">
        Back to Peylo
      </Link>
      <h1 className="mt-8 text-4xl font-black text-[var(--text-bright)]">
        Terms of Service
      </h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Effective June 14, 2026
      </p>
      <div className="mt-8 space-y-7 leading-7 text-[var(--text-primary)]">
        <LegalSection title="Educational use">
          Peylo provides general financial education through practice questions. It
          does not provide personalized financial, investment, tax, legal, or
          accounting advice. You remain responsible for financial decisions.
        </LegalSection>
        <LegalSection title="Accounts">
          You must provide accurate account information, protect access to your
          account, and notify us of suspected unauthorized use. You may not misuse
          the service, interfere with its operation, or attempt to access another
          user&apos;s data.
        </LegalSection>
        <LegalSection title="Learning content">
          Content may contain errors or become outdated. Peylo may update,
          reorganize, add, or remove curriculum and features. Progress, rewards,
          streaks, quests, and virtual items have no cash value.
        </LegalSection>
        <LegalSection title="Availability and termination">
          The service is provided as available without a guarantee of uninterrupted
          operation. We may suspend accounts that violate these terms. You may stop
          using Peylo at any time.
        </LegalSection>
        <LegalSection title="Liability">
          To the extent permitted by law, Peylo is not liable for indirect,
          incidental, or consequential losses arising from use of the service or
          reliance on educational content.
        </LegalSection>
        <LegalSection title="Changes">
          We may revise these terms. Continued use after an updated effective date
          means you accept the revised terms.
        </LegalSection>
      </div>
    </main>
  );
}

function LegalSection({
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
