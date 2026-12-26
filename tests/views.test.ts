import { describe, expect, it } from "vitest";
import { isWeekday } from "@/lib/clock";
import { homeView } from "@/lib/home";
import { planKitchen } from "@/lib/layout";
import { PEOPLE } from "@/lib/people";
import { priceKitchen } from "@/lib/price";
import { SEED_BOOKS, seedQuotes, yearOfQuotes } from "@/lib/seed";
import { EARLIER_MONTHS } from "@/lib/seed-earlier";
import { customerQuote, finalQuoteEmail, quoteDetail, quoteRow, visitCards } from "@/lib/views";
import { quoteYear } from "@/lib/quote-weeks";
import { priceSteps } from "@/lib/visit-changes";

const [owner, estimator, measurer] = PEOPLE;
const quotes = seedQuotes();
const year = yearOfQuotes();

describe("what a role may see", () => {
  it("shows the shop's cost to the owner only", () => {
    expect(quoteDetail(quotes[0], owner).cost).toBeGreaterThan(0);
    expect(quoteDetail(quotes[0], estimator).cost).toBeNull();
  });

  it("sends the measurer no money at all", () => {
    const json = JSON.stringify(visitCards(quotes, measurer));
    expect(json).toContain("Samir Haddad");
    expect(json).not.toMatch(/estimate|total|amount|low|cost|deposit|price/i);
  });

  it("never puts the customer's secret link or payment ids on an office page", () => {
    const json = JSON.stringify(quotes.map((quote) => quoteDetail(quote, owner)));
    expect(json).not.toMatch(/sessionId|paymentIntent|"key"/);
  });

  it("keeps office notes out of the customer's page", () => {
    expect(JSON.stringify(customerQuote(quotes[3]))).not.toMatch(/log|lines|total|email/);
  });
});

describe("the sample data", () => {
  it("gives every row the final price, or the estimate before the visit", () => {
    for (const quote of quotes) expect(quoteRow(quote).value).toBe(quote.final?.price.total ?? quote.estimate.total);
  });

  it("holds only kitchens that can be built, and visits on weekdays without clashes", () => {
    const slots = year.flatMap((quote) => (quote.visit ? [`${quote.visit.date} ${quote.visit.time}`] : []));
    expect(new Set(slots).size).toBe(slots.length);
    expect(year.every((quote) => !quote.visit || isWeekday(quote.visit.date))).toBe(true);
    for (const quote of year) {
      expect(planKitchen(quote.kitchen).problems).toEqual([]);
      if (quote.final) expect(planKitchen(quote.final.kitchen).problems).toEqual([]);
    }
  });
});

it("drafts an email whose lines add up to the final price", () => {
  const quote = quoteDetail(quotes[6], owner);
  const { body, to } = finalQuoteEmail(quote, "Gus Holloway");
  expect(to).toBe("joanna.pike@mail.example");
  expect(body).toContain(`Total: $${quote.final!.price.total.toLocaleString("en-US")}`);
  expect(body.startsWith("Hi Joanna,")).toBe(true);
});

describe("the office home", () => {
  const home = homeView(year, EARLIER_MONTHS, SEED_BOOKS, owner);

  it("puts the kitchen that can go out first, then the late calls", () => {
    expect(home.queue.map((quote) => quote.name)).toEqual(["Ray Castellano", "Walter Quinn", "Theo Nakamura", "Joanna Pike", "Devon Marsh"]);
    expect(home.queue.map((quote) => quote.task)).toEqual(["send", "call", "call", "send", "measure"]);
    // Devon Marsh was visited yesterday; the deposit is three weeks old.
    expect(home.queue.map((quote) => quote.days)).toEqual([2, 9, 9, 1, 1]);
  });

  it("offers the measured kitchen that waited longest, then the next one, then nothing", () => {
    const without = (...names: string[]) => homeView(year.filter((quote) => !names.includes(quote.contact.name)), EARLIER_MONTHS, SEED_BOOKS, owner).ready;
    expect(home.ready?.name).toBe("Ray Castellano");
    expect(without("Ray Castellano")?.name).toBe("Joanna Pike");
    expect(without("Joanna Pike", "Ray Castellano")).toBeNull();
  });

  it("carries no secret link, payment id or shop cost", () => {
    expect(JSON.stringify(home)).not.toMatch(/sessionId|paymentIntent|"key"|"cost"|sample-q/);
  });
});

describe("the year of quotes by week", () => {
  const weeks = quoteYear(year);
  const sum = (list: number[]) => list.reduce((total, n) => total + n, 0);

  it("puts every quote of the year into one week", () => {
    expect(weeks).toHaveLength(52);
    expect(weeks.at(-1)!.monday).toBe("2027-01-04");
    expect(sum(weeks.map((week) => week.count))).toBe(year.length);
  });

  it("counts the same money as the rows of that week", () => {
    const rows = year.map(quoteRow);
    for (const week of weeks) {
      const made = rows.filter((row) => row.week === week.monday);
      expect(sum(made.map((row) => row.value))).toBe(week.quoted);
      expect(sum(made.filter((row) => row.status === "won").map((row) => row.value))).toBe(week.ordered);
    }
  });
});

describe("the steps of the price after a visit", () => {
  const { kitchen, estimate, final } = quotes[6];
  const { prices } = SEED_BOOKS.find((book) => book.version === quotes[6].bookVersion)!;
  const steps = (...off: Parameters<typeof priceSteps>[3]) => priceSteps(kitchen, final!.kitchen, prices, off);

  it("lead from the price of the design to the saved final price without a gap", () => {
    const all = steps();
    expect(all.map((step) => step.id)).toEqual(["island", "width", "side", "right"]);
    expect(all[0].from).toBe(estimate.total);
    all.slice(1).forEach((step, i) => expect(step.from).toBe(all[i].to));
    expect(all.at(-1)!.to).toBe(final!.price.total);
  });

  it("leave a change out when it is switched off", () => {
    const [, , side, right] = steps("side");
    expect(side.isOn).toBe(false);
    expect(right.from).toBe(side.from);
    const kept = { ...final!.kitchen, sizes: { ...final!.kitchen.sizes, side: kitchen.sizes.side } };
    expect(right.to).toBe(priceKitchen(kept, prices).total);
  });

  it("do not let go of the shorter island while the shorter wall needs it", () => {
    expect(steps()[0].canSwitch).toBe(false);
    expect(steps("width")[0].canSwitch).toBe(true);
  });

  it("name the price lines a change touches", () => {
    expect(steps()[0].lines).toContain("island");
    expect(steps()[2].lines).toEqual(expect.arrayContaining(["base", "wall", "install"]));
  });

});
