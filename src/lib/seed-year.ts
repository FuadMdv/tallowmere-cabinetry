import { addDays, isWeekday, mondayOf, TODAY } from "./clock";
import type { Kitchen, Sizes } from "./kitchen";
import { withIsland } from "./layout";
import type { SeedQuote } from "./seed";
import { VISIT_TIMES } from "./visits";

// A made-up year of closed quotes. Only the kitchens and dates are made here; the prices come from the price
// books, as for every other quote. The numbers are drawn from a fixed start, so the year is always the same.

/** New quotes in each of the 52 weeks up to this one. Spring and early fall are busy, July and the holidays are not. */
const QUOTES_PER_WEEK = [
  1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5, 3, 4,
  3, 4, 2, 3, 4, 3, 2, 3, 2, 3, 1, 2, 1,
  1, 0, 1, 2, 1, 2, 2, 3, 4, 3, 4, 5, 4,
  3, 4, 3, 2, 3, 1, 2, 2, 1, 1, 0, 0, 0,
];
/** A quote needs about this long to become an order, so the newest weeks have few orders yet. */
const DAYS_TO_ORDER = 45;
const SHARE_WON = 0.46;
const START = 7;

const FIRST_NAMES = ["Amelia", "Barrett", "Celia", "Dominic", "Esther", "Felix", "Greta", "Harold", "Imani", "Jonah", "Keiko", "Leon", "Maribel", "Nolan", "Odette", "Pavel", "Quincy", "Rosalind", "Stefan", "Talia", "Umar", "Vivian", "Wesley", "Yasmin"];
const LAST_NAMES = ["Abernathy", "Bellamy", "Cardoso", "Dunmore", "Eastwick", "Farrow", "Grantham", "Hollander", "Ibarra", "Jessup", "Kowalczyk", "Lockwood", "Mbeki", "Norwood", "Oyelaran", "Prescott", "Radcliffe", "Soriano", "Thackeray", "Valdez", "Winslow"];
const STREETS = ["Alder Street", "Bridge Street", "Canal Street", "Elm Court", "Garden Street", "Linden Road", "Mason Road", "Orchard Lane", "Quarry Road", "Tanner Street"];
const DISTRICTS = ["Hillcrest", "Northside", "Old Mill", "Riverside", "Union Park", "Westbrook"];
const LOST_REASONS = ["Chose stock cabinets", "Chose another shop", "Moved the project to next year", "No answer after two calls"];

/** Numbers from 0 to 1 that look random and repeat on every start (mulberry32). */
function numbersFrom(start: number) {
  let state = start;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), 1 | state);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 2 ** 32;
  };
}

export function pastYear(today: SeedQuote[]): SeedQuote[] {
  const next = numbersFrom(START);
  const between = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const pick = <T>(list: readonly T[]) => list[between(0, list.length - 1)];
  const chance = (share: number) => next() < share;

  const firstMonday = addDays(mondayOf(TODAY), -7 * (QUOTES_PER_WEEK.length - 1));
  const names = new Set(today.map((quote) => quote.name));
  const takenTimes = new Set(today.flatMap((quote) => (quote.visit ? [quote.visit.join(" ")] : [])));

  const newName = () => {
    let name: string;
    do name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    while (names.has(name));
    names.add(name);
    return name;
  };

  /** The first free time of the one measurer, from a day on. */
  const freeVisit = (from: string): NonNullable<SeedQuote["visit"]> => {
    const time = isWeekday(from) && VISIT_TIMES.find((t) => !takenTimes.has(`${from} ${t}`));
    if (!time) return freeVisit(addDays(from, 1));
    takenTimes.add(`${from} ${time}`);
    return [from, time];
  };

  const newKitchen = (): Kitchen => {
    const layout = pick(["straight", "l", "l", "l", "u", "u", "galley"] as const);
    const depth = layout === "galley" ? between(34, 40) : between(48, 66);
    const sizes: Sizes = { width: between(44, 74) * 3, depth: depth * 3, side: between(34, 48) * 3, right: between(34, 44) * 3, front: between(34, 42) * 3 };
    const kitchen: Kitchen = {
      layout,
      sizes,
      island: 0,
      door: pick(["slab", "shaker", "shaker", "shaker", "beadboard", "inset"] as const),
      finish: pick(["chalk", "fog", "sage", "harbor", "pine", "soot", "oak", "oak", "walnut"] as const),
      hardware: pick(["knob", "cup", "bar", "push"] as const),
      extras: (["pantry", "crown", "softClose"] as const).filter(() => chance(0.5)),
      swaps: [],
    };
    if (layout === "galley" || !chance(0.45)) return kitchen;
    const { island } = withIsland(kitchen, between(16, 32) * 3);
    // A little shorter than the room allows, so it still fits after the visit.
    return island >= 51 ? { ...kitchen, island: island - 3 } : kitchen;
  };

  const newQuote = (created: string): SeedQuote => {
    const base = { created, name: newName(), area: `${pick(STREETS)}, ${pick(DISTRICTS)}`, kitchen: newKitchen() };
    const daysToClose = DAYS_TO_ORDER - between(0, 12);
    const isWon = chance(SHARE_WON) && addDays(created, DAYS_TO_ORDER) < TODAY;
    if (!isWon) return { ...base, status: "lost", closed: addDays(created, 14), lostReason: pick(LOST_REASONS) };

    const visit = freeVisit(addDays(created, between(7, 11)));
    return {
      ...base,
      status: "won",
      visit,
      // The tape usually finds a wall that is an inch or two shorter.
      measured: { on: visit[0], sizes: { width: base.kitchen.sizes.width - between(0, 2) } },
      sent: addDays(visit[0], between(2, 4)),
      closed: addDays(created, daysToClose),
    };
  };

  return QUOTES_PER_WEEK.flatMap((count, week) =>
    Array.from({ length: count }, () => between(0, 4))
      .sort()
      .map((weekday) => newQuote(addDays(firstMonday, week * 7 + weekday))),
  );
}
