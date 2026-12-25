import { z } from "zod";
import { daysBetween } from "./clock";
import { sizesSchema, type Kitchen } from "./kitchen";
import { planKitchen } from "./layout";
import type { Estimate } from "./price";
import { slotSchema, type Slot, type Visit } from "./visits";

export const STATUSES = {
  new: "New",
  deposit: "Deposit paid",
  measured: "Measured",
  sent: "Final quote sent",
  won: "Won",
  lost: "Lost",
} as const;
export type Status = keyof typeof STATUSES;
export const OPEN_STATUSES: Status[] = ["new", "deposit", "measured", "sent"];

export const DEPOSIT_DOLLARS = 250;
/** After this many days without an answer the office calls the customer. */
export const FOLLOW_UP_DAYS = 7;

export type Deposit = {
  status: "none" | "waiting" | "paid" | "refunded";
  sessionId: string | null;
  /** Stripe needs it to send the money back. Null for a payment on the test page. */
  paymentIntent: string | null;
  paidOn: string | null;
};

export type FinalQuote = { kitchen: Kitchen; price: Estimate; measuredOn: string; sentOn: string | null };
export type LogEntry = { on: string; text: string };

export type Quote = {
  id: string;
  /** Long random value in the customer's link. The short id is easy to guess, so it never opens a quote. */
  key: string;
  createdOn: string;
  contact: { name: string; email: string; area: string; note: string };
  kitchen: Kitchen;
  /** The price book this quote was made with. A later price change does not touch it. */
  bookVersion: string;
  estimate: Estimate;
  status: Status;
  visit: Visit | null;
  deposit: Deposit;
  final: FinalQuote | null;
  closedOn: string | null;
  /** Set when a second payment arrives for a paid quote. Someone has to send it back in Stripe. */
  extraPayment: string | null;
  log: LogEntry[];
};

/** A rule was broken. `status` is the HTTP status the API answers with. */
export class RuleError extends Error {
  constructor(message: string, readonly status = 409) {
    super(message);
  }
}

export const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("measure"), sizes: sizesSchema, island: z.number().int().min(0).max(120) }),
  z.object({ action: z.literal("mark-sent") }),
  z.object({ action: z.literal("win") }),
  z.object({ action: z.literal("lose"), reason: z.string().trim().min(3).max(200) }),
  z.object({ action: z.literal("move-visit"), slot: slotSchema }),
  z.object({ action: z.literal("refund") }),
]);
export type QuoteAction = z.infer<typeof actionSchema>;
export type ActionName = QuoteAction["action"];

export function allowedActions(quote: Quote, today: string): ActionName[] {
  const list: ActionName[] = [];
  if (quote.status === "deposit") list.push("move-visit");
  // Nobody can measure a room before the day of the visit.
  if (quote.status === "deposit" && quote.visit && quote.visit.date <= today) list.push("measure");
  if (quote.status === "measured") list.push("mark-sent");
  if (quote.status === "sent") list.push("win");
  if (OPEN_STATUSES.includes(quote.status) && quote.deposit.status !== "paid") list.push("lose");
  // A paid quote closes by sending the deposit back, so nobody is lost with their money still here.
  if (OPEN_STATUSES.includes(quote.status) && quote.deposit.status === "paid") list.push("refund");
  return list;
}

const logged = (quote: Quote, on: string, text: string, change: Partial<Quote>): Quote => ({
  ...quote,
  ...change,
  log: [...quote.log, { on, text }],
});

/** Moves a quote one step. `priceFinal` uses the price book version the quote was made with. */
export function applyAction(quote: Quote, action: QuoteAction, today: string, priceFinal: (kitchen: Kitchen) => Estimate): Quote {
  if (!allowedActions(quote, today).includes(action.action)) {
    throw new RuleError(`This is not possible while the quote is "${STATUSES[quote.status]}".`);
  }
  switch (action.action) {
    case "measure": {
      const kitchen = { ...quote.kitchen, sizes: action.sizes, island: action.island };
      const { problems } = planKitchen(kitchen);
      if (problems.length) throw new RuleError(problems.join(" "), 422);
      const final = { kitchen, price: priceFinal(kitchen), measuredOn: today, sentOn: null };
      return logged(quote, today, "Room measured", { status: "measured", final });
    }
    case "mark-sent":
      return logged(quote, today, "Final quote sent", { status: "sent", final: { ...quote.final!, sentOn: today } });
    case "win":
      return logged(quote, today, "Customer said yes", { status: "won", closedOn: today });
    case "lose":
      return logged(quote, today, `Closed: ${action.reason}`, { status: "lost", closedOn: today, visit: null });
    case "move-visit":
      return logged(quote, today, "Visit time changed", { visit: { ...action.slot, heldUntil: null } });
    case "refund":
      return logged(quote, today, "Deposit sent back, quote closed", {
        status: "lost",
        closedOn: today,
        visit: null,
        deposit: { ...quote.deposit, status: "refunded" },
      });
  }
}

export type Payment = { eventId: string; sessionId: string; quoteKey: string; amountCents: number; currency: string; paymentIntent: string | null };

/** Books the visit once the money has arrived. `isTaken` says whether another customer has the slot by now. */
export function settleDeposit(quote: Quote, payment: Payment, today: string, isTaken: (slot: Slot) => boolean): Quote {
  if (payment.amountCents !== DEPOSIT_DOLLARS * 100 || payment.currency !== "usd") {
    throw new RuleError("The payment is not the $250 deposit.", 422);
  }
  if (quote.deposit.status === "paid" || quote.deposit.status === "refunded") {
    if (quote.deposit.sessionId === payment.sessionId) return quote;
    return logged(quote, today, "A second deposit arrived. Send it back in Stripe.", { extraPayment: payment.sessionId });
  }
  const deposit: Deposit = { status: "paid", sessionId: payment.sessionId, paymentIntent: payment.paymentIntent, paidOn: today };
  // The quote was closed while the customer was paying: take the money, reopen it and let the office decide.
  const slotIsFree = quote.visit !== null && !isTaken(quote.visit);
  return logged(quote, today, slotIsFree ? "Deposit paid, visit booked" : "Deposit paid, but the visit time was gone", {
    status: "deposit",
    closedOn: null,
    deposit,
    visit: slotIsFree ? { ...quote.visit!, heldUntil: null } : null,
  });
}

export type NextStep = {
  text: string;
  tone: "quiet" | "accent" | "bad";
  /** The same without the days, for a table that shows them in a column of their own. */
  short?: string;
};

/** What the office has to do next, in the words of the table. */
export function nextStep(quote: Quote, today: string): NextStep {
  if (quote.extraPayment) return { text: "Send back the second deposit", tone: "bad" };
  switch (quote.status) {
    case "new": {
      const age = daysBetween(quote.createdOn, today);
      return age >= FOLLOW_UP_DAYS ? { text: `Call, ${age} days old`, short: "Call, no deposit yet", tone: "bad" } : { text: "Waiting for a deposit", tone: "quiet" };
    }
    case "deposit":
      if (!quote.visit) return { text: "Pick a new visit time", tone: "bad" };
      return quote.visit.date < today ? { text: "Enter the measured sizes", tone: "accent" } : { text: "Visit is booked", tone: "quiet" };
    case "measured":
      return { text: "Send the final quote", tone: "accent" };
    case "sent": {
      const silent = daysBetween(quote.final!.sentOn!, today);
      return silent >= FOLLOW_UP_DAYS ? { text: `Call, no answer in ${silent} days`, short: "Call, no answer yet", tone: "bad" } : { text: "Waiting for an answer", tone: "quiet" };
    }
    default:
      return { text: "", tone: "quiet" };
  }
}
