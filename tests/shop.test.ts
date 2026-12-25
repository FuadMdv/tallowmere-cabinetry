import Stripe from "stripe";
import { beforeEach, describe, expect, it } from "vitest";
import { TODAY } from "@/lib/clock";
import { DEFAULT_KITCHEN, kitchenFromQuery, kitchenToQuery } from "@/lib/kitchen";
import { readWebhook } from "@/lib/payments";
import { PEOPLE } from "@/lib/people";
import { priceKitchen } from "@/lib/price";
import { allowedActions, nextStep, type Payment } from "@/lib/quotes";
import { SEED_BOOKS, seedQuotes } from "@/lib/seed";
import { actOnQuote, createQuote, payOnTestPage, PriceChanged, publishBook, settlePayment, startCheckout, type NewQuote } from "@/lib/shop";
import { MemoryStore, shopData } from "@/lib/store";
import { bookableDays, HOLD_MS, type Slot } from "@/lib/visits";

const [owner, estimator, measurer] = PEOPLE;
const NOW = 1_800_000_000_000;
const slot: Slot = { date: "2027-01-12", time: "11:30" };
const { low, high } = priceKitchen(DEFAULT_KITCHEN, SEED_BOOKS[2].prices);
const input: NewQuote = {
  kitchen: DEFAULT_KITCHEN,
  shown: { low, high },
  contact: { name: "June Abbott", email: "june@mail.example", area: "Mill Street, Riverside", note: "" },
};
const paymentFor = (quoteKey: string, change: Partial<Payment> = {}): Payment => ({
  eventId: "evt_1", sessionId: "cs_1", quoteKey, amountCents: 25_000, currency: "usd", paymentIntent: "pi_1", ...change,
});

let store: MemoryStore;
beforeEach(() => {
  store = new MemoryStore(shopData(seedQuotes()));
});

describe("a new quote", () => {
  it("is priced by the server", async () => {
    const quote = await createQuote(store, input);
    expect(quote).toMatchObject({ id: "Q-1017", status: "new", bookVersion: "2027-1", estimate: { low, high } });
  });

  it("is refused when the browser shows another price", async () => {
    await expect(createQuote(store, { ...input, shown: { low: 100, high: 200 } })).rejects.toBeInstanceOf(PriceChanged);
  });

  it("is refused when the kitchen cannot be built", async () => {
    const tooLong = { ...DEFAULT_KITCHEN, island: 120 };
    await expect(createQuote(store, { ...input, kitchen: tooLong })).rejects.toMatchObject({ status: 422 });
  });

  it("travels in the address without loss", () => {
    const kitchen = { ...DEFAULT_KITCHEN, extras: ["crown" as const, "pantry" as const], swaps: ["back.base.1", "left.wall.0"] };
    expect(kitchenFromQuery(Object.fromEntries(new URLSearchParams(kitchenToQuery(kitchen))))).toEqual(kitchen);
    expect(kitchenFromQuery({ layout: "castle" })).toBeNull();
  });
});

describe("the deposit", () => {
  it("holds the time while one customer pays, and lets it go afterwards", async () => {
    const [first, second] = [await createQuote(store, input), await createQuote(store, input)];
    await startCheckout(store, first.key, slot, "http://localhost", NOW);
    await expect(startCheckout(store, second.key, slot, "http://localhost", NOW + 1000)).rejects.toThrow("just taken");
    await startCheckout(store, second.key, slot, "http://localhost", NOW + HOLD_MS + 1);
    expect((await store.quoteByKey(second.key))?.visit).toMatchObject(slot);
  });

  it("lets the same customer come back to the payment page", async () => {
    const quote = await createQuote(store, input);
    await startCheckout(store, quote.key, slot, "http://localhost", NOW);
    await expect(startCheckout(store, quote.key, slot, "http://localhost", NOW)).resolves.toContain("test-checkout");
  });

  it("refuses weekends, the past and booked times", async () => {
    const quote = await createQuote(store, input);
    const start = (wanted: Slot) => startCheckout(store, quote.key, wanted, "http://localhost", NOW);
    await expect(start({ date: "2027-01-09", time: "09:00" })).rejects.toThrow("weekday");
    await expect(start({ date: TODAY, time: "09:00" })).rejects.toThrow("weekday");
    await expect(start({ date: "2027-01-12", time: "09:00" })).rejects.toThrow("just taken");
  });

  it("books the visit once, however often the webhook repeats", async () => {
    const quote = await createQuote(store, input);
    await startCheckout(store, quote.key, slot, "http://localhost", NOW);
    expect(await settlePayment(store, paymentFor(quote.key), NOW)).toBe("settled");
    expect(await settlePayment(store, paymentFor(quote.key), NOW)).toBe("repeated");
    // The same payment under another event id changes nothing either.
    await settlePayment(store, paymentFor(quote.key, { eventId: "evt_2" }), NOW);
    const saved = (await store.quoteByKey(quote.key))!;
    expect(saved).toMatchObject({ status: "deposit", visit: { ...slot, heldUntil: null }, deposit: { status: "paid" }, extraPayment: null });
    expect(saved.log).toHaveLength(2);
  });

  it("does not accept another amount, and tries again after a failure", async () => {
    const quote = await createQuote(store, input);
    await startCheckout(store, quote.key, slot, "http://localhost", NOW);
    await expect(settlePayment(store, paymentFor(quote.key, { amountCents: 100 }), NOW)).rejects.toThrow("$250");
    expect(await settlePayment(store, paymentFor(quote.key), NOW)).toBe("settled");
  });

  it("keeps a late payment but asks for a new time when the slot is gone", async () => {
    const [late, quick] = [await createQuote(store, input), await createQuote(store, input)];
    await startCheckout(store, late.key, slot, "http://localhost", NOW);
    const afterHold = NOW + HOLD_MS + 1;
    await startCheckout(store, quick.key, slot, "http://localhost", afterHold);
    await settlePayment(store, paymentFor(quick.key), afterHold);
    await settlePayment(store, paymentFor(late.key, { eventId: "evt_2", sessionId: "cs_2" }), afterHold);
    const saved = (await store.quoteByKey(late.key))!;
    expect(saved).toMatchObject({ status: "deposit", visit: null, deposit: { status: "paid" } });
    expect(nextStep(saved, TODAY)).toEqual({ text: "Pick a new visit time", tone: "bad" });
  });

  it("flags a second payment for the same quote", async () => {
    const quote = await createQuote(store, input);
    await startCheckout(store, quote.key, slot, "http://localhost", NOW);
    await settlePayment(store, paymentFor(quote.key), NOW);
    await settlePayment(store, paymentFor(quote.key, { eventId: "evt_2", sessionId: "cs_2" }), NOW);
    expect(await store.quoteByKey(quote.key)).toMatchObject({ extraPayment: "cs_2", deposit: { sessionId: "cs_1" } });
  });

  it("goes the same way from the test page", async () => {
    const quote = await createQuote(store, input);
    await expect(payOnTestPage(store, quote.key)).rejects.toThrow("nothing to pay");
    await startCheckout(store, quote.key, slot, "http://localhost");
    expect(await payOnTestPage(store, quote.key)).toBe("settled");
    expect(await payOnTestPage(store, quote.key)).toBe("repeated");
  });
});

describe("the Stripe webhook", () => {
  const secret = "whsec_for_tests_only";
  const stripeEvent = (session: object, type = "checkout.session.completed") =>
    JSON.stringify({ id: "evt_9", object: "event", type, data: { object: { id: "cs_9", amount_total: 25_000, currency: "usd", payment_intent: "pi_9", payment_status: "paid", metadata: { quoteKey: "k" }, ...session } } });
  const sign = (payload: string, withSecret = secret) => Stripe.webhooks.generateTestHeaderString({ payload, secret: withSecret });

  it("accepts a signed event and nothing else", () => {
    const body = stripeEvent({});
    expect(readWebhook(body, sign(body), secret)).toEqual(paymentFor("k", { eventId: "evt_9", sessionId: "cs_9", paymentIntent: "pi_9" }));
    expect(() => readWebhook(body, sign(body, "whsec_someone_else"), secret)).toThrow();
    expect(() => readWebhook(body.replace("25000", "1"), sign(body), secret)).toThrow();
  });

  it("skips unpaid sessions and other events", () => {
    const unpaid = stripeEvent({ payment_status: "unpaid" });
    const other = stripeEvent({}, "checkout.session.expired");
    expect(readWebhook(unpaid, sign(unpaid), secret)).toBeNull();
    expect(readWebhook(other, sign(other), secret)).toBeNull();
  });
});

describe("the office", () => {
  const paid = "Q-1008";
  const { sizes } = seedQuotes()[7].kitchen;

  it("prices the measured room with the book the quote was made with", async () => {
    const quote = await actOnQuote(store, measurer, paid, { action: "measure", sizes: { ...sizes, width: 170 }, island: 72 });
    const book = SEED_BOOKS.find((b) => b.version === "2026-2")!;
    expect(quote.bookVersion).toBe("2026-2");
    expect(quote.final!.price).toEqual(priceKitchen(quote.final!.kitchen, book.prices));
    expect(quote.estimate).toEqual(seedQuotes()[7].estimate);
  });

  it("takes no sizes before the day of the visit", async () => {
    const { kitchen } = (await store.quoteById("Q-1014"))!;
    await expect(actOnQuote(store, measurer, "Q-1014", { action: "measure", sizes: kitchen.sizes, island: 0 })).rejects.toMatchObject({ status: 409 });
  });

  it("walks a quote from measured to won, one step at a time", async () => {
    await expect(actOnQuote(store, estimator, paid, { action: "win" })).rejects.toMatchObject({ status: 409 });
    await actOnQuote(store, measurer, paid, { action: "measure", sizes, island: 72 });
    await actOnQuote(store, estimator, paid, { action: "mark-sent" });
    expect(await actOnQuote(store, estimator, paid, { action: "win" })).toMatchObject({ status: "won", closedOn: TODAY });
  });

  it("sends a deposit back before a paid quote can close, and frees the visit time", async () => {
    const before = (await store.quoteById("Q-1014"))!;
    expect(allowedActions(before, TODAY)).toContain("refund");
    expect(allowedActions(before, TODAY)).not.toContain("lose");
    await expect(actOnQuote(store, estimator, "Q-1014", { action: "refund" })).rejects.toMatchObject({ status: 403 });
    expect(await actOnQuote(store, owner, "Q-1014", { action: "refund" })).toMatchObject({ status: "lost", visit: null, deposit: { status: "refunded" } });
    const next = await createQuote(store, input);
    await expect(startCheckout(store, next.key, { date: "2027-01-12", time: "09:00" }, "http://localhost")).resolves.toBeTruthy();
  });

  it("does not move a visit onto another one", async () => {
    const move = (date: string, time: Slot["time"]) => actOnQuote(store, estimator, "Q-1013", { action: "move-visit", slot: { date, time } });
    await expect(move("2027-01-12", "09:00")).rejects.toThrow("taken");
    expect((await move("2027-01-13", "14:00")).visit).toEqual({ date: "2027-01-13", time: "14:00", heldUntil: null });
  });

  it("gives new prices to new quotes only", async () => {
    const prices = { ...SEED_BOOKS[2].prices, walnut: 1.4 };
    const old = (await store.quoteById("Q-1005"))!;
    await expect(publishBook(store, estimator, { startsOn: TODAY, note: "Walnut", prices })).rejects.toMatchObject({ status: 403 });
    await expect(publishBook(store, owner, { startsOn: "2027-01-05", note: "Walnut", prices })).rejects.toMatchObject({ status: 422 });
    expect((await publishBook(store, owner, { startsOn: TODAY, note: "Walnut", prices })).version).toBe("2027-2");
    expect(await store.quoteById("Q-1005")).toEqual(old);
    const walnut = { ...DEFAULT_KITCHEN, finish: "walnut" as const };
    const range = priceKitchen(walnut, prices);
    expect((await createQuote(store, { ...input, kitchen: walnut, shown: range })).bookVersion).toBe("2027-2");
  });
});

it("offers only weekdays that are at least two days away", () => {
  const days = bookableDays(TODAY);
  expect(days[0]).toBe("2027-01-08");
  expect(days).not.toContain("2027-01-09");
  expect(days).toContain("2027-01-12");
});
