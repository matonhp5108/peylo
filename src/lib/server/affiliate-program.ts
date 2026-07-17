import { randomBytes, randomInt } from "node:crypto";
import type Stripe from "stripe";
import { getAdminDb } from "./admin-db";
import { getStripe } from "./stripe";

export const AFFILIATE_COMMISSION_CENTS = 100;
export const AFFILIATE_INVITE_CHANCE_PERCENT = 25;

type AffiliateAccountRow = {
  id: string;
  user_id: string;
  code: string;
  status: "active" | "paused" | "closed";
  stripe_connect_account_id: string | null;
  connect_status: "pending" | "active" | "restricted";
  lifetime_earnings_cents: number;
};

export async function findActiveAffiliate(code: string) {
  const { data } = await getAdminDb()
    .from("affiliate_accounts")
    .select("id, user_id, code, status, stripe_connect_account_id, connect_status, lifetime_earnings_cents")
    .eq("code", code.trim().toUpperCase())
    .eq("status", "active")
    .eq("connect_status", "active")
    .maybeSingle();
  return data as AffiliateAccountRow | null;
}

export async function createAffiliateCode(name: string) {
  const prefix =
    name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 10)
      .toUpperCase() || "PEYLO";

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const suffix = randomBytes(3).toString("hex").toUpperCase();
    const code = `${prefix}-${suffix}`;
    const { data } = await getAdminDb()
      .from("affiliate_accounts")
      .select("id")
      .eq("code", code)
      .maybeSingle();
    if (!data) return code;
  }
  throw new Error("Could not create a unique affiliate code");
}

export function selectAffiliateInvitation() {
  return randomInt(100) < AFFILIATE_INVITE_CHANCE_PERCENT;
}

export async function ensureAffiliateConnectAccount(
  affiliateAccountId: string,
  userId: string,
  fullName: string,
  email: string,
) {
  const admin = getAdminDb();
  const { data: current } = await admin
    .from("affiliate_accounts")
    .select("stripe_connect_account_id")
    .eq("id", affiliateAccountId)
    .eq("user_id", userId)
    .single();

  if (current?.stripe_connect_account_id) {
    return current.stripe_connect_account_id as string;
  }

  const account = await getStripe().v2.core.accounts.create({
    contact_email: email,
    display_name: fullName,
    dashboard: "express",
    defaults: {
      currency: "cad",
      locales: ["en-CA"],
      responsibilities: {
        fees_collector: "application",
        losses_collector: "application",
      },
      profile: {
        doing_business_as: fullName,
        product_description: "Peylo affiliate referral commissions",
      },
    },
    configuration: {
      recipient: {
        capabilities: {
          stripe_balance: {
            stripe_transfers: { requested: true },
          },
        },
      },
    },
    metadata: {
      affiliate_account_id: affiliateAccountId,
      user_id: userId,
    },
  });

  const { error } = await admin
    .from("affiliate_accounts")
    .update({
      stripe_connect_account_id: account.id,
      connect_status: "pending",
      updated_at: new Date().toISOString(),
    })
    .eq("id", affiliateAccountId)
    .eq("user_id", userId);
  if (error) {
    throw new Error(`Could not save connected account: ${error.message}`);
  }
  return account.id;
}

export async function createAffiliateOnboardingLink(
  connectAccountId: string,
  origin: string,
) {
  return getStripe().v2.core.accountLinks.create({
    account: connectAccountId,
    use_case: {
      type: "account_onboarding",
      account_onboarding: {
        configurations: ["recipient"],
        collection_options: {
          fields: "eventually_due",
          future_requirements: "include",
        },
        refresh_url: `${origin}/api/affiliate/connect`,
        return_url: `${origin}/api/affiliate/connect?return=1`,
      },
    },
  });
}

export async function syncAffiliateConnectStatus(affiliateAccountId: string) {
  const admin = getAdminDb();
  const { data: affiliate } = await admin
    .from("affiliate_accounts")
    .select("stripe_connect_account_id")
    .eq("id", affiliateAccountId)
    .single();
  const connectAccountId = affiliate?.stripe_connect_account_id as string | null;
  if (!connectAccountId) return "pending" as const;

  const account = await getStripe().v2.core.accounts.retrieve(connectAccountId, {
    include: ["configuration.recipient"],
  });
  const balance = account.configuration?.recipient?.capabilities?.stripe_balance;
  const active =
    balance?.stripe_transfers?.status === "active" &&
    balance?.payouts?.status === "active";
  const restricted =
    balance?.stripe_transfers?.status === "restricted" ||
    balance?.payouts?.status === "restricted";
  const status = active ? "active" : restricted ? "restricted" : "pending";

  await admin
    .from("affiliate_accounts")
    .update({ connect_status: status, updated_at: new Date().toISOString() })
    .eq("id", affiliateAccountId);

  if (status === "active") {
    await transferPendingAffiliateCommissions(affiliateAccountId);
  }
  return status;
}

export async function transferPendingAffiliateCommissions(
  affiliateAccountId: string,
) {
  const admin = getAdminDb();
  const { data: affiliate } = await admin
    .from("affiliate_accounts")
    .select("stripe_connect_account_id, connect_status")
    .eq("id", affiliateAccountId)
    .maybeSingle();
  if (
    !affiliate?.stripe_connect_account_id ||
    affiliate.connect_status !== "active"
  ) {
    return;
  }

  const { data: referrals } = await admin
    .from("affiliate_referrals")
    .select("id")
    .eq("affiliate_account_id", affiliateAccountId);
  const referralIds = (referrals ?? []).map((row: { id: string }) => row.id);
  if (!referralIds.length) return;

  const { data: commissions } = await admin
    .from("affiliate_commissions")
    .select("id, stripe_invoice_id, amount_cents, currency")
    .in("referral_id", referralIds)
    .eq("status", "pending");

  for (const commission of commissions ?? []) {
    try {
      const transfer = await getStripe().transfers.create(
        {
          amount: commission.amount_cents,
          currency: commission.currency,
          destination: affiliate.stripe_connect_account_id,
          transfer_group: `affiliate_${commission.stripe_invoice_id}`,
          metadata: {
            affiliate_account_id: affiliateAccountId,
            commission_id: commission.id,
            stripe_invoice_id: commission.stripe_invoice_id,
          },
        },
        { idempotencyKey: `affiliate_commission_${commission.stripe_invoice_id}` },
      );
      await admin
        .from("affiliate_commissions")
        .update({
          stripe_transfer_id: transfer.id,
          transfer_error: null,
          status: "transferred",
        })
        .eq("id", commission.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Transfer failed";
      await admin
        .from("affiliate_commissions")
        .update({ transfer_error: message.slice(0, 500) })
        .eq("id", commission.id);
      throw error;
    }
  }
}

export async function recordAffiliateReferral(
  subscription: Stripe.Subscription,
  subscriberUserId: string,
) {
  const affiliateAccountId = subscription.metadata.affiliate_account_id;
  if (!affiliateAccountId) return;

  const admin = getAdminDb();
  const { data: account } = await admin
    .from("affiliate_accounts")
    .select("id, user_id, status")
    .eq("id", affiliateAccountId)
    .eq("status", "active")
    .maybeSingle();

  if (!account || account.user_id === subscriberUserId) return;

  await admin.from("affiliate_referrals").upsert(
    {
      affiliate_account_id: account.id,
      subscriber_user_id: subscriberUserId,
      stripe_subscription_id: subscription.id,
      status: subscription.status === "canceled" ? "cancelled" : "active",
    },
    { onConflict: "subscriber_user_id" },
  );
}

export async function recordRenewalCommission(invoice: Stripe.Invoice) {
  if (invoice.billing_reason !== "subscription_cycle" || invoice.status !== "paid") {
    return;
  }

  const subscription = invoice.parent?.subscription_details?.subscription;
  const subscriptionId =
    typeof subscription === "string" ? subscription : subscription?.id;
  if (!subscriptionId) return;

  const admin = getAdminDb();
  const { data: referral } = await admin
    .from("affiliate_referrals")
    .select("id, affiliate_account_id")
    .eq("stripe_subscription_id", subscriptionId)
    .eq("status", "active")
    .maybeSingle();
  if (!referral) return;

  const { data: inserted, error } = await admin
    .from("affiliate_commissions")
    .insert({
      referral_id: referral.id,
      stripe_invoice_id: invoice.id,
      amount_cents: AFFILIATE_COMMISSION_CENTS,
      currency: "cad",
    })
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code !== "23505") {
      throw new Error(`Could not record affiliate commission: ${error.message}`);
    }
  }

  let commissionId = inserted?.id as string | undefined;
  if (!commissionId) {
    const { data: existing } = await admin
      .from("affiliate_commissions")
      .select("id")
      .eq("stripe_invoice_id", invoice.id)
      .single();
    commissionId = existing?.id as string | undefined;
  }
  if (!commissionId) {
    throw new Error("Could not locate the affiliate commission after insert");
  }
  await transferPendingAffiliateCommissions(referral.affiliate_account_id);
}
