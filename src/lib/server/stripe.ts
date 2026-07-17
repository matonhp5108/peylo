import Stripe from "stripe";

type StripeMode = "test" | "live";

let stripeClient: Stripe | null = null;
let stripeClientMode: StripeMode | null = null;

export function getStripeMode(): StripeMode {
  const devModeEnabled =
    process.env.STRIPE_DEV_MODE === undefined
      ? process.env.NODE_ENV === "development"
      : process.env.STRIPE_DEV_MODE === "true";

  return process.env.NODE_ENV === "development" && devModeEnabled
    ? "test"
    : "live";
}

function stripeEnvName(mode: StripeMode, suffix: string) {
  return `STRIPE_${mode.toUpperCase()}_${suffix}`;
}

function requiredStripeEnv(suffix: string) {
  const mode = getStripeMode();
  const name = stripeEnvName(mode, suffix);
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required when Stripe is in ${mode} mode`);
  }
  return value;
}

export function getStripe() {
  const mode = getStripeMode();
  if (!stripeClient || stripeClientMode !== mode) {
    stripeClient = new Stripe(requiredStripeEnv("SECRET_KEY"));
    stripeClientMode = mode;
  }
  return stripeClient;
}

export function getStripeWebhookSecret() {
  return requiredStripeEnv("WEBHOOK_SECRET");
}
