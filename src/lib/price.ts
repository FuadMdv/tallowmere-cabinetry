import { z } from "zod";
import { DOORS, EXTRAS, FINISHES, HARDWARE, type Kitchen } from "./kitchen";
import { boxesOf, planKitchen, type Box } from "./layout";

// Everything here is whole dollars. The same functions run in the browser for the live price
// and on the server before a quote is saved.

const dollars = z.number().min(0).max(20_000);
const factor = z.number().min(0.5).max(3);

/** The prices of one price book version. The shop's own costs are kept apart, in `CostShares`. */
export const pricesSchema = z.object({
  /** A box costs a fixed part plus a part for every inch of width. */
  baseBox: dollars, baseInch: dollars,
  wallBox: dollars, wallInch: dollars,
  /** Three drawers instead of doors, and what open shelves save. */
  drawerBank: dollars, openShelf: dollars,
  cornerBase: dollars, cornerWall: dollars, tall: dollars,
  /** An island box is a base box with a finished back. */
  islandBack: dollars,
  slab: factor, shaker: factor, beadboard: factor, inset: factor,
  painted: factor, oak: factor, walnut: factor,
  knob: dollars, cup: dollars, bar: dollars, push: dollars,
  crownFoot: dollars, softCloseDrawer: dollars,
  installVisit: dollars, installBox: dollars,
});
export type Prices = z.infer<typeof pricesSchema>;
export type PriceKey = keyof Prices;

export type LineId = "base" | "wall" | "corner" | "tall" | "island" | "door" | "finish" | "hardware" | "crown" | "softClose" | "install";
export type Line = { id: LineId; label: string; detail: string; amount: number };
export type Range = { low: number; high: number };
export type Estimate = Range & { total: number; lines: Line[] };

/** The part of each line that the shop spends. Only the owner may see it. */
export type CostShares = Record<LineId, number>;

const SPREAD = 0.08;
const roundTo50 = (n: number) => Math.round(n / 50) * 50;
const count = (n: number, one: "box" | "unit") => `${n} ${n === 1 ? one : { box: "boxes", unit: "units" }[one]}`;
const percent = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(Math.round(n * 100))}%`;
export const money = (n: number) => `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US")}`;
export const moneyRange = ({ low, high }: Range) => `${money(low)} – ${money(high)}`;

/** One box in painted shaker. Door style and finish come on top as factors. */
export function boxPrice(box: Box, prices: Prices): number {
  const base = prices.baseBox + prices.baseInch * box.width + (box.drawers === 3 ? prices.drawerBank : 0);
  switch (box.kind) {
    case "base": return base;
    case "wall": return Math.max(0, prices.wallBox + prices.wallInch * box.width - (box.doors === 0 ? prices.openShelf : 0));
    case "island": return base + prices.islandBack;
    case "corner-base": return prices.cornerBase;
    case "corner-wall": return prices.cornerWall;
    case "tall": return prices.tall;
  }
}

export function priceKitchen(kitchen: Kitchen, prices: Prices): Estimate {
  const boxes = boxesOf(planKitchen(kitchen));
  if (!boxes.length) return { low: 0, high: 0, total: 0, lines: [] };

  const sum = (list: Box[]) => list.reduce((total, box) => total + boxPrice(box, prices), 0);
  const of = (...kinds: Box["kind"][]) => boxes.filter((box) => kinds.includes(box.kind));
  const groups = { base: of("base"), wall: of("wall"), corner: of("corner-base", "corner-wall"), tall: of("tall"), island: of("island") };
  const cabinets = sum(boxes);

  const door = DOORS[kitchen.door];
  const finish = FINISHES[kitchen.finish];
  const doorFactor = prices[kitchen.door];
  const finishFactor = prices[finish.kind];
  const drawers = boxes.reduce((n, box) => n + box.drawers, 0);
  const pieces = drawers + boxes.reduce((n, box) => n + box.doors, 0);
  const crownFeet = Math.ceil(of("wall", "corner-wall").reduce((n, box) => n + box.width, 0) / 12);

  const lines: Line[] = [
    { id: "base", label: "Base cabinets", detail: count(groups.base.length, "box"), amount: sum(groups.base) },
    { id: "wall", label: "Wall cabinets", detail: count(groups.wall.length, "box"), amount: sum(groups.wall) },
    { id: "corner", label: "Corner units", detail: count(groups.corner.length, "unit"), amount: sum(groups.corner) },
    { id: "tall", label: EXTRAS.pantry.name, detail: "24″ wide", amount: sum(groups.tall) },
    { id: "island", label: "Island", detail: count(groups.island.length, "box"), amount: sum(groups.island) },
    { id: "door", label: `${door.name} doors`, detail: `${percent(doorFactor - 1)} on cabinets`, amount: cabinets * (doorFactor - 1) },
    { id: "finish", label: finish.name, detail: `${percent(finishFactor - 1)} on cabinets`, amount: cabinets * doorFactor * (finishFactor - 1) },
    { id: "hardware", label: HARDWARE[kitchen.hardware].name, detail: `${pieces} × ${money(prices[kitchen.hardware])}`, amount: pieces * prices[kitchen.hardware] },
  ];
  if (kitchen.extras.includes("crown")) {
    lines.push({ id: "crown", label: EXTRAS.crown.name, detail: `${crownFeet} ft × ${money(prices.crownFoot)}`, amount: crownFeet * prices.crownFoot });
  }
  if (kitchen.extras.includes("softClose")) {
    lines.push({ id: "softClose", label: EXTRAS.softClose.name, detail: `${drawers} × ${money(prices.softCloseDrawer)}`, amount: drawers * prices.softCloseDrawer });
  }
  lines.push({ id: "install", label: "Delivery and install", detail: count(boxes.length, "box"), amount: prices.installVisit + boxes.length * prices.installBox });

  // Lines are rounded first and then added, so the column on screen always adds up to the total.
  const shown = lines.map((line) => ({ ...line, amount: Math.round(line.amount) })).filter((line) => line.amount !== 0);
  const total = shown.reduce((n, line) => n + line.amount, 0);
  return { total, low: roundTo50(total * (1 - SPREAD)), high: roundTo50(total * (1 + SPREAD)), lines: shown };
}

export type Mover = { label: string; amount: number };

/** What each choice adds, compared with the plainest one: painted shaker doors, knobs, no extras, no island. */
export function priceMovers(kitchen: Kitchen, prices: Prices): Mover[] {
  const { total } = priceKitchen(kitchen, prices);
  const without = (change: Partial<Kitchen>) => total - priceKitchen({ ...kitchen, ...change }, prices).total;
  const movers: Mover[] = [
    { label: `${DOORS[kitchen.door].name} doors`, amount: without({ door: "shaker" }) },
    { label: `${FINISHES[kitchen.finish].name} finish`, amount: without({ finish: "chalk" }) },
    { label: HARDWARE[kitchen.hardware].name, amount: without({ hardware: "knob" }) },
    { label: "Cabinets you changed", amount: without({ swaps: [] }) },
    { label: "Island", amount: without({ island: 0 }) },
    ...kitchen.extras.map((extra) => ({ label: EXTRAS[extra].name, amount: without({ extras: kitchen.extras.filter((e) => e !== extra) }) })),
  ];
  return movers.filter((mover) => mover.amount !== 0).sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
}

export function costOf(lines: Line[], shares: CostShares): number {
  return Math.round(lines.reduce((sum, line) => sum + line.amount * shares[line.id], 0));
}
