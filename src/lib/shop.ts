import { randomUUID } from "node:crypto";
import { z } from "zod";
import { shortDate, clockTime, today } from "./clock";
import { kitchenSchema } from "./kitchen";
import { planKitchen } from "./layout";
import { closeStripeSession, depositCents, hasStripe, hasTestPage, openStripeSession, refundStripe } from "./payments";
import { can, type Person } from "./people";
import { priceKitchen } from "./price";
import { bookOn, nextVersion, type newBookSchema, type PriceBook } from "./price-books";
import { applyAction, RuleError, settleDeposit, type Payment, type Quote, type QuoteAction } from "./quotes";
import type { Store } from "./store";
import { blocks, HOLD_MS, isBookable, sameSlot, type Slot } from "./visits";

// What the shop does, step by step. Routes check the input and the person, then call one of these.

export const newQuoteSchema = z.object({
  kitchen: kitchenSchema,
  /** The range on the screen. The server compares it with its own. */
  shown: z.object({ low: z.number(), high: z.number() }),
  contact: z.object({
    name: z.string().trim().min(2, "Write your name").max(80),
    email: z.email("Write a full email address").max(120),
    area: z.string().trim().min(3, "Write your street and district").max(120),
    note: z.string().trim().max(400),
  }),
});
export type NewQuote = z.infer<typeof newQuoteSchema>;

export class PriceChanged extends RuleError {
  constructor(readonly range: { low: number; high: number }) {
    super("The prices changed while you were designing. Look at the new range and save it again.");
  }
}

const takenBy = (quotes: Quote[], except: string, now: number): Slot[] =>
  quotes.filter((quote) => quote.id !== except && quote.visit && blocks(quote.visit, now)).map((quote) => quote.visit!);

export async function takenSlots(store: Store, now = Date.now()): Promise<Slot[]> {
  return takenBy(await store.quotes(), "", now);
}

export async function createQuote(store: Store, input: NewQuote): Promise<Quote> {
  const { problems } = planKitchen(input.kitchen);
  if (problems.length) throw new RuleError(problems.join(" "), 422);
  const book = bookOn(await store.books(), today());
  const estimate = priceKitchen(input.kitchen, book.prices);
  const { low, high } = estimate;
  if (low !== input.shown.low || high !== input.shown.high) throw new PriceChanged({ low, high });
  return store.addQuote({
    key: randomUUID(),
    createdOn: today(),
    contact: input.contact,
    kitchen: input.kitchen,
    bookVersion: book.version,
    estimate,
    status: "new",
    visit: null,
    deposit: { status: "none", sessionId: null, paymentIntent: null, paidOn: null },
    final: null,
    closedOn: null,
    extraPayment: null,
    log: [{ on: today(), text: "Quote made" }],
  });
}

async function priceBookOf(store: Store, quote: Quote): Promise<PriceBook> {
  const book = (await store.books()).find((b) => b.version === quote.bookVersion);
  if (!book) throw new Error(`Price book ${quote.bookVersion} is missing`);
  return book;
}

/** Holds the visit time, checks the price once more and opens the payment page. Returns its address. */
export async function startCheckout(store: Store, key: string, slot: Slot, origin: string, now = Date.now()): Promise<string> {
  const quote = await store.quoteByKey(key);
  if (!quote) throw new RuleError("We cannot find this quote.", 404);
  if (quote.status !== "new") throw new RuleError("This quote already has a visit or is closed.");
  if (!isBookable(slot, today())) throw new RuleError("Choose a weekday from the list.", 422);

  const { prices } = await priceBookOf(store, quote);
  if (priceKitchen(quote.kitchen, prices).total !== quote.estimate.total) {
    throw new RuleError("The saved price does not match the kitchen. Please start a new quote.");
  }

  const stripe = hasStripe();
  if (!stripe && !hasTestPage()) throw new RuleError("Online payment is not open yet. Please write to us.", 503);
  if (stripe && quote.deposit.sessionId) await closeStripeSession(quote.deposit.sessionId);

  await store.updateQuote(quote.id, (current, all) => {
    if (current.status !== "new") throw new RuleError("This quote already has a visit.");
    if (takenBy(all, current.id, now).some((taken) => sameSlot(taken, slot))) {
      throw new RuleError("Someone has just taken this time. Choose another one.");
    }
    return { ...current, visit: { ...slot, heldUntil: now + HOLD_MS } };
  });

  const session = stripe
    ? await openStripeSession({ quoteKey: key, quoteId: quote.id, email: quote.contact.email, origin, visitText: `${shortDate(slot.date)} at ${clockTime(slot.time)}` })
    : { id: `test_${randomUUID()}`, url: `/quote/${key}/test-checkout` };
  // The webhook can only arrive after the customer has this address, so the session is saved in time.
  await store.updateQuote(quote.id, (current) => ({ ...current, deposit: { ...current.deposit, status: "waiting", sessionId: session.id } }));
  return session.url;
}

/** Safe to call twice with the same event: Stripe repeats a webhook until it gets an answer. */
export async function settlePayment(store: Store, payment: Payment, now = Date.now()): Promise<"settled" | "repeated" | "unknown"> {
  const quote = await store.quoteByKey(payment.quoteKey);
  if (!quote) return "unknown";
  const isNew = await store.settleOnce(payment.eventId, quote.id, (current, all) =>
    settleDeposit(current, payment, today(), (slot) => takenBy(all, current.id, now).some((taken) => sameSlot(taken, slot))),
  );
  return isNew ? "settled" : "repeated";
}

/** The "Pay" button of the test page. It goes through the same code as a Stripe webhook. */
export async function payOnTestPage(store: Store, key: string) {
  if (!hasTestPage()) throw new RuleError("The test page is off.", 404);
  const quote = await store.quoteByKey(key);
  if (!quote?.deposit.sessionId) throw new RuleError("There is nothing to pay here.", 404);
  const { sessionId } = quote.deposit;
  return settlePayment(store, { eventId: `event_${sessionId}`, sessionId, quoteKey: key, amountCents: depositCents, currency: "usd", paymentIntent: null });
}

export async function actOnQuote(store: Store, person: Person, id: string, action: QuoteAction, now = Date.now()): Promise<Quote> {
  if (!can(person, action.action)) throw new RuleError("Your role cannot do this.", 403);
  const quote = await store.quoteById(id);
  if (!quote) throw new RuleError("We cannot find this quote.", 404);
  const { prices } = await priceBookOf(store, quote);
  const step = (current: Quote, all: Quote[]) => {
    if (action.action === "move-visit") {
      if (!isBookable(action.slot, today())) throw new RuleError("Choose a weekday from the list.", 422);
      if (takenBy(all, id, now).some((taken) => sameSlot(taken, action.slot))) throw new RuleError("This time is taken.");
    }
    return applyAction(current, action, today(), (kitchen) => priceKitchen(kitchen, prices));
  };
  if (action.action === "refund" && quote.deposit.paymentIntent && hasStripe()) {
    // Check the rule first, then move the money, then write it down. Stripe ignores a repeated refund.
    step(quote, []);
    await refundStripe(quote.id, quote.deposit.paymentIntent);
  }
  return store.updateQuote(id, step);
}

export async function publishBook(store: Store, person: Person, input: z.infer<typeof newBookSchema>): Promise<PriceBook> {
  if (!can(person, "edit-price-book")) throw new RuleError("Only the owner changes prices.", 403);
  const books = await store.books();
  if (input.startsOn < today()) throw new RuleError("New prices cannot start in the past.", 422);
  if (books.some((book) => book.startsOn === input.startsOn)) throw new RuleError("Another version starts on that day.");
  const book = { ...input, version: nextVersion(books, input.startsOn) };
  await store.addBook(book);
  return book;
}
