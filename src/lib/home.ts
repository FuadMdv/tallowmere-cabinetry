import { daysBetween, TODAY } from "./clock";
import type { Kitchen } from "./kitchen";
import type { Person } from "./people";
import type { Prices } from "./price";
import type { PriceBook } from "./price-books";
import { nextStep, type NextStep, type Quote } from "./quotes";
import { salesYear, type MonthTotals, type SalesYear } from "./sales-months";
import { finalQuoteEmail, kitchenName, quoteDetail, valueOf } from "./views";

// The morning screen: the kitchens that wait for the office today, the measured one that can go out, and the year of sales.

/** What the office has to do for a waiting quote. The list shows an icon for each. */
export type Task = "call" | "send" | "measure" | "visit" | "refund";
export type WaitingQuote = {
  id: string;
  name: string;
  kitchenName: string;
  /** With the measured sizes, once the office has them. */
  kitchen: Kitchen;
  task: Task;
  step: string;
  value: number;
  days: number;
};

/** A measured quote with everything the browser needs to price it again. */
export type ReadyQuote = {
  id: string;
  name: string;
  kitchenName: string;
  designed: Kitchen;
  measured: Kitchen;
  range: { low: number; high: number };
  prices: Prices;
  email: ReturnType<typeof finalQuoteEmail>;
};

/** `queue` is in the order of work; the measured quote in `ready` is one of them. */
export type HomeView = { sales: SalesYear; ready: ReadyQuote | null; queue: WaitingQuote[] };

export function homeView(quotes: Quote[], earlier: MonthTotals[], books: PriceBook[], person: Person): HomeView {
  const ready = readyQuote(quotes, books, person);
  const isReady = (quote: Quote) => quote.id === ready?.id;
  const toDo = quotes.filter((quote) => toneOf(quote) !== "quiet").sort(byUrgency);
  return {
    sales: salesYear(quotes, earlier),
    ready,
    queue: [...toDo.filter(isReady), ...toDo.filter((quote) => !isReady(quote))].map(waitingQuote),
  };
}

function waitingQuote(quote: Quote): WaitingQuote {
  const { short, text } = nextStep(quote, TODAY);
  return {
    id: quote.id,
    name: quote.contact.name,
    kitchenName: kitchenName(quote.kitchen),
    kitchen: quote.final?.kitchen ?? quote.kitchen,
    task: taskOf(quote),
    step: short ?? text,
    value: valueOf(quote),
    days: daysBetween(waitsSince(quote), TODAY),
  };
}

function taskOf({ extraPayment, status, visit }: Quote): Task {
  if (extraPayment) return "refund";
  if (status === "measured") return "send";
  if (status === "deposit") return visit ? "measure" : "visit";
  return "call";
}

/** The visit itself is not in the log, so a quote without sizes waits since its day. */
const waitsSince = (quote: Quote) => (taskOf(quote) === "measure" ? quote.visit!.date : quote.log.at(-1)!.on);

/** Late things first, then things to do. The larger kitchen wins a tie. */
const URGENCY: NextStep["tone"][] = ["bad", "accent", "quiet"];
const toneOf = (quote: Quote) => nextStep(quote, TODAY).tone;
const byUrgency = (a: Quote, b: Quote) => URGENCY.indexOf(toneOf(a)) - URGENCY.indexOf(toneOf(b)) || valueOf(b) - valueOf(a);

/** Of the measured kitchens, the one that has waited longest for its final quote. */
function readyQuote(quotes: Quote[], books: PriceBook[], person: Person): ReadyQuote | null {
  const [quote] = quotes.filter((q) => q.status === "measured" && q.final).sort((a, b) => waitsSince(a).localeCompare(waitsSince(b)));
  const book = quote && books.find(({ version }) => version === quote.bookVersion);
  if (!quote?.final || !book) return null;
  return {
    id: quote.id,
    name: quote.contact.name,
    kitchenName: kitchenName(quote.kitchen),
    designed: quote.kitchen,
    measured: quote.final.kitchen,
    range: { low: quote.estimate.low, high: quote.estimate.high },
    prices: book.prices,
    email: finalQuoteEmail(quoteDetail(quote, person), person.name),
  };
}
