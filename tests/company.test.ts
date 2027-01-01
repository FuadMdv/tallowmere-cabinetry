import { beforeAll, describe, expect, it } from "vitest";
import { endSession, saveAccount, signIn, staffOf } from "@/company/accounts";
import { migrate } from "@/company/migrate";
import { tableState } from "@/company/table-state";
import { addExample, companyTables, exampleShop } from "@/company/tables";
import { TODAY } from "@/lib/clock";
import { DEFAULT_KITCHEN } from "@/lib/kitchen";
import { PEOPLE } from "@/lib/people";
import { priceKitchen } from "@/lib/price";
import { bookOn } from "@/lib/price-books";
import { sharedStore, type Db } from "@/lib/shared-state";
import { actOnQuote, createQuote, publishBook, settlePayment, startCheckout } from "@/lib/shop";
import { MemoryStore, READS, type ShopData, type Store } from "@/lib/store";
import { bookableDays, type Slot } from "@/lib/visits";
import { openEmptyDatabase } from "./empty-database";

let db: Db;
let store: Store;
const state = () => tableState(db, companyTables);
const [owner] = PEOPLE;
const slot: Slot = { date: bookableDays(TODAY)[8], time: "14:00" };

beforeAll(async () => {
  db = await openEmptyDatabase();
  await addExample(db);
  store = sharedStore<ShopData, Store>(state(), (data) => new MemoryStore(data), READS);
});

async function newQuote(name: string) {
  const { low, high } = priceKitchen(DEFAULT_KITCHEN, bookOn(await store.books(), TODAY).prices);
  return createQuote(store, { kitchen: DEFAULT_KITCHEN, shown: { low, high }, contact: { name, email: "test@mail.example", area: "Mill Street, Riverside", note: "" } });
}
const checkout = (key: string) => startCheckout(store, key, slot, "http://localhost");
async function pay(key: string, eventId: string) {
  const { deposit } = (await store.quoteByKey(key))!;
  return settlePayment(store, { eventId, sessionId: deposit.sessionId!, quoteKey: key, amountCents: 25_000, currency: "usd", paymentIntent: "pi_1" });
}

describe("the shop's own tables", () => {
  it("get each migration once", async () => {
    expect(await migrate(db, async (sql) => { if (sql.includes("insert into applied_migrations")) throw new Error("ran again"); })).toEqual([]);
  });

  it("give back everything the example put in", async () => {
    expect(await state().read()).toEqual(exampleShop());
  });

  it("carry a kitchen from the design to a paid visit, and count a repeated payment once", async () => {
    const { id, key } = await newQuote("June Abbott");
    await checkout(key);
    expect((await store.quoteById(id))!.visit!.heldUntil).toBeGreaterThan(Date.now());
    expect(await pay(key, "evt_1")).toBe("settled");
    expect(await pay(key, "evt_1")).toBe("repeated");
    expect(await store.quoteById(id)).toMatchObject({ status: "deposit", visit: { ...slot, heldUntil: null }, deposit: { status: "paid", paymentIntent: "pi_1" } });
  });

  it("give one visit time to one of two customers", async () => {
    const [first, second] = [await newQuote("Ann Birch"), await newQuote("Ben Alder")];
    const later: Slot = { ...slot, date: bookableDays(TODAY)[9] };
    const both = await Promise.allSettled([first, second].map(({ key }) => startCheckout(store, key, later, "http://localhost")));
    expect(both.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
  });

  it("send a deposit back and close the quote", async () => {
    const paid = (await store.quotes()).find((quote) => quote.contact.name === "June Abbott")!;
    await actOnQuote(store, owner, paid.id, { action: "refund" });
    const [row] = await db.query("select status::text as status from deposits where quote_id = $1", [Number(paid.id.slice(2))]);
    expect(row.status).toBe("refunded");
    expect((await store.quoteById(paid.id))!.visit).toBeNull();
  });

  it("add a price book and leave old quotes on their own", async () => {
    const before = (await store.quotes())[0].bookVersion;
    const { prices } = bookOn(await store.books(), TODAY);
    const { version } = await publishBook(store, owner, { startsOn: "2027-02-01", note: "Hinges went up", prices: { ...prices, knob: 12 } });
    expect((await store.books()).at(-1)).toMatchObject({ version, prices: { knob: 12 } });
    expect((await store.quotes())[0].bookVersion).toBe(before);
  });

  it("save nothing when a step is refused", async () => {
    const { length } = await store.quotes();
    await expect(state().change((data) => { data.quotes.pop(); throw new Error("refused"); })).rejects.toThrow("refused");
    expect(await store.quotes()).toHaveLength(length);
  });
});


describe("sign-in", () => {
  const PASSWORD = "a long test password";
  const EMAIL = "somebody@company.example";
  let staffId: string;
  beforeAll(async () => {
    staffId = String((await db.query("select id from staff order by name limit 1"))[0].id);
    await saveAccount(db, staffId, "Somebody@Company.example", PASSWORD);
  });

  it("opens a session, keeps only its hash and ends it", async () => {
    const token = await signIn(db, EMAIL, PASSWORD);
    expect((await staffOf(db, token))?.id).toBe(staffId);
    expect(await db.query("select 1 from sessions where token_hash = $1", [token])).toEqual([]);
    await endSession(db, token);
    expect(await staffOf(db, token)).toBeNull();
  });

  it("answers the same to a wrong password and an unknown email, and refuses a short password", async () => {
    for (const email of [EMAIL, "nobody@company.example"]) await expect(signIn(db, email, "wrong")).rejects.toThrow("The email or the password is wrong.");
    await expect(saveAccount(db, staffId, EMAIL, "short")).rejects.toThrow(/12 characters/);
  });

  it("locks the account after five wrong tries, and a new password opens it and ends old sessions", async () => {
    const token = await signIn(db, EMAIL, PASSWORD);
    await Promise.allSettled(Array.from({ length: 8 }, () => signIn(db, EMAIL, "wrong")));
    await expect(signIn(db, EMAIL, PASSWORD)).rejects.toThrow(/Too many tries/);
    await saveAccount(db, staffId, EMAIL, PASSWORD);
    expect(await staffOf(db, token)).toBeNull();
    await signIn(db, EMAIL, PASSWORD);
  });
});
