import Stripe from "stripe";
import { companyDatabase } from "@/company/database";
import { DEPOSIT_DOLLARS, RuleError, type Payment } from "./quotes";

// The demo runs Stripe in test mode only. Without keys it uses its own test page, which says so.
// A shop with its own database may take real money, and never sees the test page.

export const depositCents = DEPOSIT_DOLLARS * 100;
/** Stripe accepts 30 minutes at the least; one more keeps us clear of the limit. */
const SESSION_SECONDS = 31 * 60;

export function hasStripe(): boolean {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return false;
  if (!companyDatabase() && !/^(sk|rk)_test_/.test(key)) throw new Error("Only Stripe test keys are allowed in the demo");
  return true;
}

export const hasTestPage = () => !hasStripe() && !companyDatabase();

const client = () => new Stripe(process.env.STRIPE_SECRET_KEY!);

type NewSession = { quoteKey: string; quoteId: string; email: string; origin: string; visitText: string };

/** The amount is set here. The browser never sends one. */
export async function openStripeSession({ quoteKey, quoteId, email, origin, visitText }: NewSession): Promise<{ id: string; url: string }> {
  const back = `${origin}/quote/${quoteKey}`;
  const session = await client().checkout.sessions.create({
    mode: "payment",
    allowed_payment_method_types: ["card"],
    customer_email: email,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: depositCents,
        product_data: { name: "Refundable design deposit", description: `Measure visit, ${visitText}. Quote ${quoteId}.` },
      },
    }],
    metadata: { quoteKey },
    expires_at: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
    success_url: `${back}?paid=1`,
    cancel_url: back,
  });
  if (!session.url) throw new Error("Stripe returned no checkout address");
  return { id: session.id, url: session.url };
}

/** Closes an unpaid page before a new one opens, so one quote cannot be paid twice. */
export async function closeStripeSession(id: string): Promise<void> {
  const session = await client().checkout.sessions.retrieve(id);
  if (session.status === "complete") throw new RuleError("This deposit has just been paid. Reload the page.");
  if (session.status === "open") await client().checkout.sessions.expire(id);
}

export async function refundStripe(quoteId: string, paymentIntent: string): Promise<void> {
  await client().refunds.create({ payment_intent: paymentIntent }, { idempotencyKey: `refund-${quoteId}` });
}

/** Checks the signature and picks out a paid deposit. Null means a real event that does not matter to us. */
export function readWebhook(body: string, signature: string, secret: string): Payment | null {
  const event = Stripe.webhooks.constructEvent(body, signature, secret);
  if (event.type !== "checkout.session.completed") return null;
  const session = event.data.object;
  if (session.payment_status !== "paid" || !session.metadata?.quoteKey) return null;
  return {
    eventId: event.id,
    sessionId: session.id,
    quoteKey: session.metadata.quoteKey,
    amountCents: session.amount_total ?? 0,
    currency: session.currency ?? "",
    paymentIntent: typeof session.payment_intent === "string" ? session.payment_intent : null,
  };
}
