import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PATCH as changeQuote } from "@/app/api/admin/quotes/[id]/route";
import { POST as addPriceBook } from "@/app/api/admin/price-books/route";
import { POST as startCheckout } from "@/app/api/checkout/route";
import { POST as addQuote } from "@/app/api/quotes/route";
import { POST as webhook } from "@/app/api/stripe/webhook/route";
import { DEFAULT_KITCHEN } from "@/lib/kitchen";
import { priceKitchen } from "@/lib/price";
import { SEED_BOOKS } from "@/lib/seed";
import { getStore } from "@/lib/store";

// The routes themselves: input checks, the role from the cookie, and what comes back.

let person = "nora";
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: person }) }) }));
beforeEach(() => {
  person = "nora";
});

const secret = "whsec_for_tests_only";
const request = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api", { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) });
const { low, high } = priceKitchen(DEFAULT_KITCHEN, SEED_BOOKS[2].prices);
const contact = { name: "June Abbott", email: "june@mail.example", area: "Mill Street, Riverside", note: "" };
const order = { kitchen: DEFAULT_KITCHEN, shown: { low, high }, contact };

describe("POST /api/quotes", () => {
  it("answers with the number and the key, without prices", async () => {
    const response = await addQuote(request(order));
    expect(response.status).toBe(200);
    expect(Object.keys(await response.json())).toEqual(["id", "key"]);
  });

  it("is closed to the measurer", async () => {
    person = "dana";
    expect((await addQuote(request(order))).status).toBe(403);
  });

  it("explains bad input, and never crashes on it", async () => {
    const badEmail = await addQuote(request({ ...order, contact: { ...contact, email: "june" } }));
    expect([badEmail.status, await badEmail.json()]).toEqual([400, { error: "Write a full email address", field: "contact.email" }]);
    expect((await addQuote(request("not json"))).status).toBe(400);
    expect((await addQuote(request({ ...order, kitchen: { ...DEFAULT_KITCHEN, door: "gold" } }))).status).toBe(400);
  });

  it("sends the right range when the browser had an old price", async () => {
    const response = await addQuote(request({ ...order, shown: { low: 1, high: 2 } }));
    expect([response.status, (await response.json()).range]).toEqual([409, { low, high }]);
  });
});

describe("POST /api/stripe/webhook", () => {
  it("books the visit for a signed payment and refuses anything unsigned", async () => {
    const { key } = await (await addQuote(request(order))).json();
    await startCheckout(request({ key, slot: { date: "2027-01-14", time: "09:00" } }));
    const body = JSON.stringify({
      id: "evt_route", object: "event", type: "checkout.session.completed",
      data: { object: { id: "cs_route", amount_total: 25_000, currency: "usd", payment_status: "paid", payment_intent: "pi_route", metadata: { quoteKey: key } } },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({ payload: body, secret });

    expect((await webhook(request(body, { "stripe-signature": signature }))).status).toBe(400);
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", secret);
    expect((await webhook(request(body))).status).toBe(400);
    expect((await webhook(request(`${body} `, { "stripe-signature": signature }))).status).toBe(400);
    expect((await getStore().quoteByKey(key))?.status).toBe("new");

    expect(await (await webhook(request(body, { "stripe-signature": signature }))).json()).toEqual({ result: "settled" });
    expect(await (await webhook(request(body, { "stripe-signature": signature }))).json()).toEqual({ result: "repeated" });
    expect(await getStore().quoteByKey(key)).toMatchObject({ status: "deposit", visit: { date: "2027-01-14", heldUntil: null } });
    vi.unstubAllEnvs();
  });
});

describe("the office routes", () => {
  const change = (id: string, action: object) => changeQuote(request(action), { params: Promise.resolve({ id }) });

  it("let the measurer save sizes, without sending prices back", async () => {
    person = "dana";
    const { sizes, island } = (await getStore().quoteById("Q-1008"))!.kitchen;
    const response = await change("Q-1008", { action: "measure", sizes, island });
    expect(await response.json()).toEqual({ id: "Q-1008", status: "measured" });
  });

  it("refuse steps that belong to another role", async () => {
    person = "dana";
    expect((await change("Q-1006", { action: "mark-sent" })).status).toBe(403);
    person = "owen";
    expect((await change("Q-1006", { action: "refund" })).status).toBe(403);
    expect((await addPriceBook(request({ startsOn: "2027-02-01", note: "Mine", prices: SEED_BOOKS[2].prices }))).status).toBe(403);
  });

  it("know nothing about a quote that does not exist", async () => {
    expect((await change("Q-9999", { action: "win" })).status).toBe(404);
    expect((await change("Q-1006", { action: "delete" })).status).toBe(400);
  });
});
