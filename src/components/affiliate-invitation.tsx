"use client";

import { Building2, Check, Copy, HandCoins, Link2, X } from "@/components/peylo-icons";
import { useEffect, useState } from "react";

type AffiliateAccount = {
  code: string;
  status: string;
  connect_status: "pending" | "active" | "restricted";
  lifetime_earnings_cents: number;
};

type AffiliateStatus = {
  invited?: boolean;
  eligible?: boolean;
  account?: AffiliateAccount;
};

export function AffiliateInvitation({ streak }: { streak: number }) {
  const [status, setStatus] = useState<AffiliateStatus | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (streak < 5) return;
    let active = true;
    void fetch("/api/affiliate")
      .then(async (response) => {
        if (!response.ok) throw new Error("Affiliate status could not be loaded");
        return (await response.json()) as AffiliateStatus;
      })
      .then((next) => {
        if (active) setStatus(next);
      })
      .catch(() => {
        if (active) setStatus({ invited: false });
      });
    return () => {
      active = false;
    };
  }, [streak]);

  if (!status?.invited && !status?.account) return null;

  const affiliateUrl = status.account
    ? `${window.location.origin}/?ref=${status.account.code}`
    : "";

  async function copyLink() {
    await navigator.clipboard.writeText(affiliateUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/affiliate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: form.get("fullName"),
        payoutEmail: form.get("payoutEmail"),
        promotionDetails: form.get("promotionDetails"),
        acceptedTerms: form.get("acceptedTerms") === "on",
      }),
    });
    const result = (await response.json()) as {
      account?: AffiliateAccount;
      onboarding_url?: string;
      error?: string;
    };
    if (!result.account) {
      setError(result.error ?? "Your application could not be submitted");
      setSubmitting(false);
      return;
    }
    if (result.onboarding_url) {
      window.location.href = result.onboarding_url;
      return;
    }
    setStatus({ account: result.account });
    setFormOpen(false);
    setSubmitting(false);
  }

  if (status.account) {
    if (status.account.connect_status !== "active") {
      return (
        <div className="app-card mt-5 border-[var(--warning)] p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[rgba(165,107,11,.14)] p-2.5 text-[var(--warning)]">
              <Building2 size={23} />
            </div>
            <div>
              <p className="font-extrabold text-[var(--text-bright)]">
                Finish payout setup
              </p>
              <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
                Verify your identity and connect a bank account with Stripe before your affiliate link becomes active.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmitting(true);
              setError("");
              void fetch("/api/affiliate/connect", { method: "POST" })
                .then(async (response) => {
                  const result = (await response.json()) as { url?: string; error?: string };
                  if (!response.ok || !result.url) {
                    throw new Error(result.error ?? "Payout setup could not be opened");
                  }
                  window.location.href = result.url;
                })
                .catch((connectError) => {
                  setError(
                    connectError instanceof Error
                      ? connectError.message
                      : "Payout setup could not be opened",
                  );
                  setSubmitting(false);
                });
            }}
            disabled={submitting}
            className="raised-button focus-ring mt-4 w-full bg-[var(--warning)] px-4 py-3 text-xs text-white [border-bottom-color:#76500a] disabled:opacity-60"
          >
            {submitting ? "Opening Stripe..." : "Connect bank account"}
          </button>
          {error && <p className="mt-3 text-xs font-bold text-[var(--error)]">{error}</p>}
        </div>
      );
    }

    return (
      <div className="app-card mt-5 border-[var(--primary)] p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-[rgba(79,138,50,.14)] p-2.5 text-[var(--primary)]">
            <Link2 size={23} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-extrabold text-[var(--text-bright)]">Your affiliate link</p>
            <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
              Send this to people to start earning!
            </p>
          </div>
        </div>
        <div className="mt-4 rounded-xl bg-[var(--surface-elevated)] p-3">
          <p className="truncate text-xs font-bold text-[var(--text-primary)]">{affiliateUrl}</p>
        </div>
        <button
          type="button"
          onClick={() => void copyLink()}
          className="raised-button focus-ring mt-3 flex w-full items-center justify-center gap-2 bg-[var(--primary)] px-4 py-3 text-xs text-white [border-bottom-color:var(--primary-dark)]"
        >
          {copied ? <Check size={17} /> : <Copy size={17} />}
          {copied ? "Copied" : "Copy link"}
        </button>
        <p className="mt-3 text-center text-xs font-bold text-[var(--text-secondary)]">
          Lifetime earnings: ${(status.account.lifetime_earnings_cents / 100).toFixed(2)} CAD
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="app-card mt-5 overflow-hidden border-[var(--warning)] p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-[rgba(165,107,11,.14)] p-2.5 text-[var(--warning)]">
            <HandCoins size={25} />
          </div>
          <div>
            <p className="mt-1 font-extrabold text-[var(--text-bright)]">You&apos;re invited to earn with Peylo</p>
          </div>
        </div>
        <p className="mt-3 text-sm leading-5 text-[var(--text-secondary)]">
          Share your own link and earn $1 CAD/month per customer subscribed
        </p>
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="raised-button focus-ring mt-4 w-full bg-[var(--warning)] px-4 py-3 text-xs text-white [border-bottom-color:#76500a]"
        >
          Get my affiliate link
        </button>
      </div>
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4" role="presentation">
          <section className="app-card max-h-[90dvh] w-full max-w-lg overflow-y-auto p-5" role="dialog" aria-modal="true" aria-labelledby="affiliate-title">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="affiliate-title" className="mt-1 text-xl font-black text-[var(--text-bright)]">Apply and set up payouts</h2>
              </div>
              <button type="button" onClick={() => setFormOpen(false)} aria-label="Close form" className="focus-ring rounded-xl p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]">
                <X size={21} />
              </button>
            </div>
            <form className="mt-5 space-y-4" onSubmit={(event) => void submit(event)}>
              <AffiliateField label="Legal name" name="fullName" type="text" placeholder="Alex Morgan" />
              <AffiliateField label="Payout email" name="payoutEmail" type="email" placeholder="alex@example.com" />
              <label className="block text-sm font-extrabold text-[var(--text-bright)]">
                How will you share Peylo?
                <textarea name="promotionDetails" required minLength={10} rows={4} placeholder="Tell us where and how you plan to share your link." className="focus-ring mt-2 w-full resize-none rounded-xl border-2 border-[var(--card-stroke)] bg-[var(--surface)] px-3.5 py-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]" />
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[var(--surface-elevated)] p-3.5 text-xs font-semibold leading-5 text-[var(--text-primary)]">
                <input name="acceptedTerms" type="checkbox" required className="mt-1 size-4 accent-[var(--primary)]" />
                I agree to represent Peylo honestly. I understand commissions are $1 CAD per successful monthly renewal, excluding the customer&apos;s first month.
              </label>
              {error && <p className="text-sm font-bold text-[var(--error)]">{error}</p>}
              <button type="submit" disabled={submitting} className="raised-button focus-ring w-full bg-[var(--primary)] px-5 py-3.5 text-sm text-white [border-bottom-color:var(--primary-dark)] disabled:opacity-60">
                {submitting ? "Opening bank setup..." : "Continue to secure bank setup"}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

function AffiliateField({ label, name, type, placeholder }: { label: string; name: string; type: string; placeholder: string }) {
  return (
    <label className="block text-sm font-extrabold text-[var(--text-bright)]">
      {label}
      <input name={name} type={type} required placeholder={placeholder} className="focus-ring mt-2 w-full rounded-xl border-2 border-[var(--card-stroke)] bg-[var(--surface)] px-3.5 py-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]" />
    </label>
  );
}
