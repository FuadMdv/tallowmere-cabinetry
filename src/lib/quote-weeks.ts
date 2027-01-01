import { addDays, mondayOf, today } from "./clock";
import { OPEN_STATUSES, type Quote } from "./quotes";
import { valueOf } from "./views";

// A year of quotes by week, for the chart on the Quotes page.

export const WEEKS_SHOWN = 52;

/** One column of the chart. A quote belongs to the week it was made in. */
export type QuoteWeek = { monday: string; count: number; quoted: number; ordered: number; stillOpen: number };

const worth = (quotes: Quote[]) => quotes.reduce((sum, quote) => sum + valueOf(quote), 0);

export function quoteYear(quotes: Quote[]): QuoteWeek[] {
  const firstMonday = addDays(mondayOf(today()), -7 * (WEEKS_SHOWN - 1));
  return Array.from({ length: WEEKS_SHOWN }, (_, i) => quoteWeek(quotes, addDays(firstMonday, i * 7)));
}

function quoteWeek(quotes: Quote[], monday: string): QuoteWeek {
  const made = quotes.filter((quote) => mondayOf(quote.createdOn) === monday);
  return {
    monday,
    count: made.length,
    quoted: worth(made),
    ordered: worth(made.filter((quote) => quote.status === "won")),
    stillOpen: made.filter((quote) => OPEN_STATUSES.includes(quote.status)).length,
  };
}
