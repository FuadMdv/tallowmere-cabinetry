import { describe, expect, it } from "vitest";
import { salesYear } from "@/lib/sales-months";
import { yearOfQuotes } from "@/lib/seed";
import { EARLIER_MONTHS } from "@/lib/seed-earlier";
import { valueOf } from "@/lib/views";

const quotes = yearOfQuotes();
const sales = salesYear(quotes, EARLIER_MONTHS);
const sum = (list: number[]) => list.reduce((total, n) => total + n, 0);

describe("the year of sales on the office home", () => {
  it("ends with the last full month", () => {
    expect(sales.months).toHaveLength(12);
    expect(sales.months[0]).toBe("2026-01");
    expect(sales.months.at(-1)).toBe("2026-12");
  });

  it("has figures that are the sum of their months", () => {
    for (const measure of [sales.quoted, sales.ordered]) {
      expect(sum(measure.months)).toBe(measure.total);
      expect(sum(measure.monthsBefore)).toBe(measure.totalBefore);
    }
  });

  it("counts recent months from the quotes alone", () => {
    const october = quotes.filter((quote) => quote.createdOn.startsWith("2026-10"));
    expect(sales.quoted.months[9]).toBe(sum(october.map(valueOf)));
  });

  it("adds what was sold before the program started", () => {
    const january = quotes.filter((quote) => quote.createdOn.startsWith("2026-01"));
    expect(sales.quoted.months[0]).toBe(sum(january.map(valueOf)) + 118_460);
    expect(sales.quoted.monthsBefore[0]).toBe(186_240);
  });

  it("puts an order into the month of the answer", () => {
    const [quote] = quotes.filter((q) => q.status === "won" && q.createdOn < "2026-11" && q.closedOn! >= "2026-11");
    const alone = salesYear([quote], []);
    expect(alone.quoted.total).toBe(valueOf(quote));
    expect(alone.ordered.months[Number(quote.closedOn!.slice(5, 7)) - 1]).toBe(valueOf(quote));
  });

  it("knows no share when nobody answered", () => {
    expect(salesYear([], []).won.total).toBe(0);
    expect(sales.won.months.every((share) => share > 0 && share < 100)).toBe(true);
  });
});
