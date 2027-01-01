import type { Db } from "@/lib/shared-state";
import { TIME_ZONE, TODAY, today } from "@/lib/clock";
import { PEOPLE } from "@/lib/people";
import type { CostShares } from "@/lib/price";
import type { PriceBook } from "@/lib/price-books";
import type { Quote } from "@/lib/quotes";
import { yearOfQuotes } from "@/lib/seed";
import { shopData, type ShopData } from "@/lib/store";
import { moveDates } from "./example";
import { uuidOf } from "./ids";
import { fillTables, insertRows, type CompanyTables, type Row } from "./table-state";

const DEPOSIT_CENTS = 25_000;
/** The tables count 1001, 1002. On screen a quote is "Q-1001". */
const numberIn = (id: string) => Number(id.slice(2));

/** One table with a row for each quote that has something to say there. */
const ofQuotes = (name: string, row: (quote: Quote) => Row | null) => ({
  name,
  key: ["quote_id"],
  rows: ({ quotes }: ShopData) => quotes.flatMap((quote) => {
    const values = row(quote);
    return values ? [{ quote_id: numberIn(quote.id), ...values }] : [];
  }),
});

/** How the shop's data lies in the tables of supabase/migrations. */
export const companyTables: CompanyTables<ShopData> = {
  timeZone: TIME_ZONE,
  tables: [
    { name: "price_books", key: ["version"], rows: ({ books }) => books.map(({ version, startsOn, note, prices }) => ({ version, starts_on: startsOn, note, prices })) },
    { name: "cost_shares", key: ["line"], rows: ({ costShares }) => Object.entries(costShares).map(([line, share]) => ({ line, share })) },
    {
      name: "quotes", key: ["id"],
      rows: ({ quotes }) => quotes.map(({ id, key, createdOn, contact, kitchen, final, status, closedOn }) => ({
        id: numberIn(id), key: uuidOf(key), created_on: createdOn, customer_name: contact.name, email: contact.email, area: contact.area, note: contact.note,
        kitchen, measured_kitchen: final && final.kitchen, measured_on: final && final.measuredOn, sent_on: final && final.sentOn, status, closed_on: closedOn,
      })),
    },
    ofQuotes("quote_prices", ({ bookVersion, estimate, final }) => ({
      book_version: bookVersion, low: estimate.low, high: estimate.high, total: estimate.total, lines: estimate.lines,
      final_low: final && final.price.low, final_high: final && final.price.high, final_total: final && final.price.total, final_lines: final && final.price.lines,
    })),
    ofQuotes("deposits", ({ deposit, extraPayment }) => ({
      status: deposit.status, amount_cents: DEPOSIT_CENTS, session_id: deposit.sessionId, payment_intent: deposit.paymentIntent, paid_on: deposit.paidOn,
      extra_session_id: extraPayment,
    })),
    ofQuotes("visits", ({ visit }) => visit && {
      visit_date: visit.date, visit_time: visit.time, held_until: visit.heldUntil === null ? null : new Date(visit.heldUntil).toISOString(),
    }),
    {
      name: "quote_log", key: ["quote_id", "line"],
      rows: ({ quotes }) => quotes.flatMap(({ id, log }) => log.map(({ on, text }, line) => ({ quote_id: numberIn(id), line, logged_on: on, entry: text }))),
    },
    { name: "earlier_months", key: ["month"], rows: ({ earlierMonths }) => earlierMonths.map((totals) => ({ ...totals, month: `${totals.month}-01` })) },
    { name: "stripe_events", key: ["id"], rows: ({ seenEvents }) => [...seenEvents].map((id) => ({ id })) },
  ],

  open(rows) {
    const byQuote = (table: string) => new Map(rows[table].map((row) => [row.quote_id, row]));
    const [prices, deposits, visits] = [byQuote("quote_prices"), byQuote("deposits"), byQuote("visits")];
    const logs = Map.groupBy(rows.quote_log, (row) => row.quote_id);

    return {
      books: rows.price_books.map((row) => ({ version: row.version, startsOn: row.starts_on, note: row.note, prices: row.prices })) as PriceBook[],
      costShares: Object.fromEntries(rows.cost_shares.map(({ line, share }) => [line, share])) as CostShares,
      earlierMonths: rows.earlier_months.map((row) => ({ ...row, month: String(row.month).slice(0, 7) })) as ShopData["earlierMonths"],
      seenEvents: new Set(rows.stripe_events.map(({ id }) => String(id))),
      quotes: rows.quotes.map((row) => {
        const [price, deposit, visit] = [prices.get(row.id)!, deposits.get(row.id)!, visits.get(row.id)];
        return {
          id: `Q-${row.id}`, key: row.key, createdOn: row.created_on,
          contact: { name: row.customer_name, email: row.email, area: row.area, note: row.note },
          kitchen: row.kitchen, bookVersion: price.book_version,
          estimate: { low: price.low, high: price.high, total: price.total, lines: price.lines },
          status: row.status,
          visit: visit ? {
            date: visit.visit_date, time: String(visit.visit_time).slice(0, 5), heldUntil: visit.held_until === null ? null : Date.parse(String(visit.held_until)),
          } : null,
          deposit: { status: deposit.status, sessionId: deposit.session_id, paymentIntent: deposit.payment_intent, paidOn: deposit.paid_on },
          final: row.measured_kitchen ? {
            kitchen: row.measured_kitchen, measuredOn: row.measured_on, sentOn: row.sent_on,
            price: { low: price.final_low, high: price.final_high, total: price.final_total, lines: price.final_lines },
          } : null,
          closedOn: row.closed_on, extraPayment: deposit.extra_session_id,
          log: (logs.get(row.id) ?? []).map((entry) => ({ on: entry.logged_on, text: entry.entry })),
        };
      }) as Quote[],
    };
  },
};

/** The example with the keys the tables ask for. */
export function exampleShop(): ShopData {
  return shopData(yearOfQuotes().map((quote) => ({ ...quote, key: uuidOf(quote.key) })));
}

export async function addExample(db: Db) {
  const { seenEvents, ...example } = exampleShop();
  // The migration brings its own cost shares and a first price book. The example has better prices.
  await db.query("delete from price_books");
  await insertRows(db.query, "staff", PEOPLE.map(({ id, name, role }) => ({ id: uuidOf(id), name, role })));
  const tables = companyTables.tables.filter(({ name }) => name !== "cost_shares");
  await fillTables(db, { ...companyTables, tables }, { ...moveDates(example, TODAY, today()), seenEvents });
}
