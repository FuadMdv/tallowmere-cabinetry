import { addDays, today } from "./clock";
import type { Quote } from "./quotes";
import { valueOf } from "./views";

// Twelve full months of sales for the chart of the sales page, with the same months a year before.
// Recent months are counted from the quotes; what came before this program is a short table of totals.

/** `month` is "2026-10". An order or a loss belongs to the month of the answer, not of the quote. */
export type MonthTotals = { month: string; quoted: number; ordered: number; lost: number };

export type Measure = {
  /** Dollars, or whole percent for the share won. */
  total: number;
  totalBefore: number;
  months: number[];
  monthsBefore: number[];
};
export type SalesYear = { months: string[]; quoted: Measure; ordered: Measure; won: Measure };

const monthOf = (date: string) => date.slice(0, 7);
const yearBefore = (month: string) => `${Number(month.slice(0, 4)) - 1}${month.slice(4)}`;

/** The month of today is not over, so it would look like a fall. The last full month comes last. */
function fullMonths(): string[] {
  const months: string[] = [];
  let day = `${monthOf(today())}-01`;
  while (months.length < 12) {
    day = addDays(day, -1);
    months.unshift(monthOf(day));
    day = `${monthOf(day)}-01`;
  }
  return months;
}

export function salesYear(quotes: Quote[], earlier: MonthTotals[]): SalesYear {
  const totalsOf = (month: string): MonthTotals => {
    const old = earlier.find((row) => row.month === month);
    const worth = (list: Quote[]) => list.reduce((sum, quote) => sum + valueOf(quote), 0);
    const closed = quotes.filter((quote) => quote.closedOn && monthOf(quote.closedOn) === month);
    return {
      month,
      quoted: (old?.quoted ?? 0) + worth(quotes.filter((quote) => monthOf(quote.createdOn) === month)),
      ordered: (old?.ordered ?? 0) + worth(closed.filter((quote) => quote.status === "won")),
      lost: (old?.lost ?? 0) + worth(closed.filter((quote) => quote.status === "lost")),
    };
  };
  const months = fullMonths();
  const now = months.map(totalsOf);
  const before = months.map(yearBefore).map(totalsOf);

  const measure = (read: (rows: MonthTotals[]) => number): Measure => ({
    total: read(now),
    totalBefore: read(before),
    months: now.map((row) => read([row])),
    monthsBefore: before.map((row) => read([row])),
  });
  return { months, quoted: measure(sumOf("quoted")), ordered: measure(sumOf("ordered")), won: measure(shareWon) };
}

const sumOf = (key: "quoted" | "ordered" | "lost") => (rows: MonthTotals[]) => rows.reduce((sum, row) => sum + row[key], 0);

/** Of the money that got an answer. Open quotes are left out: nobody knows yet how they end. */
function shareWon(rows: MonthTotals[]): number {
  const ordered = sumOf("ordered")(rows);
  const answered = ordered + sumOf("lost")(rows);
  return answered ? Math.round((ordered / answered) * 100) : 0;
}
