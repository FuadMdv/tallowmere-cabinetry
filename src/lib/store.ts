import type { MonthTotals } from "./sales-months";
import { SEED_BOOKS, yearOfQuotes } from "./seed";
import { EARLIER_MONTHS } from "./seed-earlier";
import type { CostShares } from "./price";
import { COST_SHARES, type PriceBook } from "./price-books";
import type { Quote } from "./quotes";
import { database, postgresState, sharedStore } from "./shared-state";
import { companyDatabase } from "@/company/database";
import { tableState } from "@/company/table-state";
import { companyTables } from "@/company/tables";

/** The only door to the data. The rules are written once: src/company runs them on a shop's own tables too. */
export interface Store {
  quotes(): Promise<Quote[]>;
  quoteById(id: string): Promise<Quote | null>;
  quoteByKey(key: string): Promise<Quote | null>;
  addQuote(quote: Omit<Quote, "id">): Promise<Quote>;
  /** Reads, changes and writes one quote as a single step, with all quotes at hand for the slot check. */
  updateQuote(id: string, change: (quote: Quote, all: Quote[]) => Quote): Promise<Quote>;
  /** Like `updateQuote`, but only once per payment event. Returns false when the event was seen before. */
  settleOnce(eventId: string, id: string, change: (quote: Quote, all: Quote[]) => Quote): Promise<boolean>;
  /** Sales from before this program, by month. */
  earlierMonths(): Promise<MonthTotals[]>;
  /** What each price line costs the shop, as a share of its price. */
  costShares(): Promise<CostShares>;
  books(): Promise<PriceBook[]>;
  addBook(book: PriceBook): Promise<void>;
}

export type ShopData = { quotes: Quote[]; books: PriceBook[]; earlierMonths: MonthTotals[]; costShares: CostShares; seenEvents: Set<string> };
export const shopData = (quotes: Quote[]): ShopData => ({ quotes, books: [...SEED_BOOKS], earlierMonths: EARLIER_MONTHS, costShares: COST_SHARES, seenEvents: new Set() });

export class MemoryStore implements Store {
  constructor(private data: ShopData) {}

  async quotes() {
    return [...this.data.quotes];
  }
  async quoteById(id: string) {
    return this.data.quotes.find((quote) => quote.id === id) ?? null;
  }
  async quoteByKey(key: string) {
    return this.data.quotes.find((quote) => quote.key === key) ?? null;
  }
  async addQuote(quote: Omit<Quote, "id">) {
    const last = Math.max(1000, ...this.data.quotes.map((q) => Number(q.id.slice(2))));
    const saved = { ...quote, id: `Q-${last + 1}` };
    this.data.quotes.push(saved);
    return saved;
  }

  // No `await` inside: in one Node process nothing can slip in between the check and the write.
  private change(id: string, change: (quote: Quote, all: Quote[]) => Quote) {
    const index = this.data.quotes.findIndex((quote) => quote.id === id);
    if (index < 0) throw new Error(`No quote ${id}`);
    this.data.quotes[index] = change(this.data.quotes[index], this.data.quotes);
    return this.data.quotes[index];
  }
  async updateQuote(id: string, change: (quote: Quote, all: Quote[]) => Quote) {
    return this.change(id, change);
  }
  async settleOnce(eventId: string, id: string, change: (quote: Quote, all: Quote[]) => Quote) {
    if (this.data.seenEvents.has(eventId)) return false;
    this.change(id, change);
    // Marked only after the change went through, so a failed event is tried again.
    this.data.seenEvents.add(eventId);
    return true;
  }

  async earlierMonths() {
    return this.data.earlierMonths;
  }
  async costShares() {
    return this.data.costShares;
  }
  async books() {
    return [...this.data.books];
  }
  async addBook(book: PriceBook) {
    this.data.books.push(book);
  }
}

// `next dev` reloads modules; the global keeps one store for all routes.
const shared = globalThis as typeof globalThis & { tallowmereStore?: Store };
export const getStore = (): Store => (shared.tallowmereStore ??= openStore());

export const READS = ["quotes", "quoteById", "quoteByKey", "earlierMonths", "costShares", "books"] as const;

function openStore(): Store {
  const company = companyDatabase();
  if (company) return sharedStore<ShopData, Store>(tableState(company, companyTables), (data) => new MemoryStore(data), READS);
  const db = database();
  const seed = () => shopData(yearOfQuotes());
  if (!db) return new MemoryStore(seed());
  return sharedStore(postgresState(db, seed), (data) => new MemoryStore(data), READS);
}
