import { daysBetween, mondayOf, today } from "./clock";
import { DOORS, FINISHES, LAYOUTS, type Kitchen } from "./kitchen";
import { can, type Person } from "./people";
import { costOf, type CostShares, type Estimate } from "./price";
import { COST_SHARES } from "./price-books";
import { allowedActions, nextStep, type ActionName, type NextStep, type Quote, type Status } from "./quotes";
import type { Visit } from "./visits";

// What each person may see. A page gets only these shapes, so a price that is hidden from a role
// is not in the page source either.

export const kitchenName = (kitchen: Kitchen) =>
  `${LAYOUTS[kitchen.layout].name}, ${DOORS[kitchen.door].name.toLowerCase()}, ${FINISHES[kitchen.finish].name.toLowerCase()}`;

export type QuoteRow = {
  id: string;
  name: string;
  kitchenName: string;
  kitchen: Kitchen;
  status: Status;
  /** The Monday of the week it was made in. */
  week: string;
  closedOn: string | null;
  low: number;
  high: number;
  final: number | null;
  /** The final price when there is one, the middle of the range before that. */
  value: number;
  step: NextStep;
  /** Since the last step for an open quote; from the design to the answer for a closed one. */
  days: number;
};

export const valueOf = (quote: Quote) => quote.final?.price.total ?? quote.estimate.total;

export function quoteRow(quote: Quote): QuoteRow {
  return {
    id: quote.id,
    name: quote.contact.name,
    kitchenName: kitchenName(quote.kitchen),
    kitchen: quote.final?.kitchen ?? quote.kitchen,
    status: quote.status,
    week: mondayOf(quote.createdOn),
    closedOn: quote.closedOn,
    low: quote.estimate.low,
    high: quote.estimate.high,
    final: quote.final?.price.total ?? null,
    value: valueOf(quote),
    step: nextStep(quote, today()),
    days: quote.closedOn ? daysBetween(quote.createdOn, quote.closedOn) : daysBetween(quote.log.at(-1)!.on, today()),
  };
}

/** A quote without its secret key and payment ids. Costs are added for the owner only. */
export type QuoteDetail = {
  id: string;
  createdOn: string;
  contact: Quote["contact"];
  status: Status;
  bookVersion: string;
  estimate: Estimate;
  kitchen: Kitchen;
  final: Quote["final"];
  visit: Visit | null;
  deposit: { status: Quote["deposit"]["status"]; paidOn: string | null };
  log: Quote["log"];
  step: NextStep;
  actions: ActionName[];
  /** Where the customer books the visit and pays the deposit. Only while both are open. */
  customerPage: string | null;
  cost: number | null;
};

export function quoteDetail(quote: Quote, person: Person, shares: CostShares = COST_SHARES): QuoteDetail {
  const { id, createdOn, contact, status, bookVersion, estimate, kitchen, final, visit, deposit, log } = quote;
  return {
    id, createdOn, contact, status, bookVersion, estimate, kitchen, final, log,
    // A time that is only held while the customer pays is not a visit yet.
    visit: visit?.heldUntil === null ? visit : null,
    deposit: { status: deposit.status, paidOn: deposit.paidOn },
    step: nextStep(quote, today()),
    actions: allowedActions(quote, today()).filter((action) => can(person, action)),
    customerPage: quote.status === "new" && can(person, "see-prices") ? `/quote/${quote.key}` : null,
    cost: can(person, "see-costs") ? costOf((final?.price ?? estimate).lines, shares) : null,
  };
}

/** A visit sheet has no money in it: the measurer works from it. */
export type VisitCard = Pick<Visit, "date" | "time"> & {
  quoteId: string;
  name: string;
  area: string;
  note: string;
  kitchen: Kitchen;
  isMeasured: boolean;
  canMeasure: boolean;
};

export function visitCards(quotes: Quote[], person: Person): VisitCard[] {
  return quotes
    .filter((quote) => quote.visit && quote.visit.heldUntil === null)
    .map((quote) => ({
      date: quote.visit!.date,
      time: quote.visit!.time,
      quoteId: quote.id,
      name: quote.contact.name,
      area: quote.contact.area,
      note: quote.contact.note,
      kitchen: quote.final?.kitchen ?? quote.kitchen,
      isMeasured: quote.final !== null,
      canMeasure: allowedActions(quote, today()).includes("measure") && can(person, "measure"),
    }));
}

/** The customer's own page. The office log, other ids and costs stay out. */
export function customerQuote(quote: Quote) {
  const { id, key, kitchen, estimate, status, visit, deposit } = quote;
  return {
    id, key, kitchen, status,
    range: { low: estimate.low, high: estimate.high },
    visit: visit && { date: visit.date, time: visit.time, isBooked: visit.heldUntil === null },
    isPaid: deposit.status === "paid",
  };
}
export type CustomerQuote = ReturnType<typeof customerQuote>;

/** A draft for the final quote. The office opens it in its own mail app, reads it and sends it by hand. */
export function finalQuoteEmail(quote: Pick<QuoteDetail, "id" | "contact" | "estimate" | "final">, sender: string) {
  const { price } = quote.final!;
  const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
  const first = quote.contact.name.split(" ")[0];
  const { low, high } = quote.estimate;
  const compared = price.total < low ? "below" : price.total > high ? "above" : "inside";
  return {
    to: quote.contact.email,
    subject: `Your final kitchen quote, ${quote.id}`,
    body: [
      `Hi ${first},`,
      "",
      `We measured your kitchen and the final price is ${usd(price.total)}. It is ${compared} the range you got from us (${usd(low)} to ${usd(high)}).`,
      "",
      ...price.lines.map((line) => `${line.label}: ${line.amount < 0 ? "−" : ""}${usd(Math.abs(line.amount))}`),
      `Total: ${usd(price.total)}`,
      "",
      "Your $250 deposit comes off this price if you go ahead. If you decide not to, we send it back.",
      "",
      sender,
      "Tallowmere Cabinetry",
    ].join("\n"),
  };
}
