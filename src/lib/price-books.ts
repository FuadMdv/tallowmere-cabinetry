import { z } from "zod";
import type { Kitchen } from "./kitchen";
import { pricesSchema, type CostShares, type PriceKey, type Prices } from "./price";

/** Prices are never edited in place. A change makes a new version with a start date. */
export type PriceBook = { version: string; startsOn: string; note: string; prices: Prices };

/** Sections and names of the price book screen. */
export const PRICE_GROUPS: { title: string; unit: "dollars" | "factor"; rows: [PriceKey, string, string][] }[] = [
  { title: "Cabinets", unit: "dollars", rows: [
    ["baseBox", "Base cabinet", "per box"], ["baseInch", "Base cabinet width", "per inch"],
    ["wallBox", "Wall cabinet", "per box"], ["wallInch", "Wall cabinet width", "per inch"],
    ["drawerBank", "Three drawers, not doors", "added per box"], ["openShelf", "Open shelves, not doors", "taken off per box"],
    ["cornerBase", "Corner base unit", "each"], ["cornerWall", "Corner wall unit", "each"],
    ["tall", "Tall pantry", "each"], ["islandBack", "Finished back for the island", "per box"],
  ] },
  { title: "Doors", unit: "factor", rows: [
    ["slab", "Slab", "× cabinets"], ["shaker", "Shaker", "× cabinets"], ["beadboard", "Beadboard", "× cabinets"], ["inset", "Inset", "× cabinets"],
  ] },
  { title: "Finish", unit: "factor", rows: [
    ["painted", "Painted colors", "× cabinets"], ["oak", "Natural oak", "× cabinets"], ["walnut", "Walnut", "× cabinets"],
  ] },
  { title: "Hardware", unit: "dollars", rows: [
    ["knob", "Knob", "per piece"], ["cup", "Cup pull", "per piece"], ["bar", "Bar pull", "per piece"], ["push", "Push to open", "per piece"],
    ["crownFoot", "Crown molding", "per foot"], ["softCloseDrawer", "Soft-close drawer", "per drawer"],
  ] },
  { title: "Install", unit: "dollars", rows: [
    ["installVisit", "Delivery", "per job"], ["installBox", "Install", "per box"],
  ] },
];

/** The book that is in force on a day: the latest one that has started. */
export function bookOn(books: PriceBook[], date: string): PriceBook {
  const started = books.filter((book) => book.startsOn <= date).sort((a, b) => b.startsOn.localeCompare(a.startsOn));
  if (!started.length) throw new Error(`No price book for ${date}`);
  return started[0];
}

export function nextVersion(books: PriceBook[], startsOn: string): string {
  const year = startsOn.slice(0, 4);
  const taken = books.filter((book) => book.version.startsWith(year)).length;
  return `${year}-${taken + 1}`;
}

export const newBookSchema = z.object({
  startsOn: z.iso.date(),
  note: z.string().trim().min(3, "Say in a few words why prices change").max(120),
  prices: pricesSchema,
});

/** One typical kitchen, used to show what a price change means for a customer. */
export const REFERENCE_KITCHEN: Kitchen = {
  layout: "l",
  sizes: { width: 120, depth: 144, side: 96, right: 96, front: 96 },
  island: 0,
  door: "shaker",
  finish: "chalk",
  hardware: "knob",
  extras: [],
  swaps: [],
};

export const COST_SHARES: CostShares = {
  base: 0.58, wall: 0.58, corner: 0.62, tall: 0.57, island: 0.6,
  door: 0.55, finish: 0.52, hardware: 0.64, crown: 0.6, softClose: 0.55, install: 0.74,
};
