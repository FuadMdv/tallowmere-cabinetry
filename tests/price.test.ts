import { describe, expect, it } from "vitest";
import { DEFAULT_KITCHEN, type Kitchen } from "@/lib/kitchen";
import { costOf, priceKitchen, priceMovers } from "@/lib/price";
import { COST_SHARES, REFERENCE_KITCHEN } from "@/lib/price-books";
import { SEED_BOOKS } from "@/lib/seed";

const prices = SEED_BOOKS[2].prices;
const price = (change: Partial<Kitchen> = {}) => priceKitchen({ ...REFERENCE_KITCHEN, ...change }, prices);
const line = (id: string, change: Partial<Kitchen>) => price(change).lines.find((l) => l.id === id)?.amount ?? 0;
const cabinets = (["base", "wall", "corner", "tall", "island"] as const).reduce((sum, id) => sum + line(id, {}), 0);

describe("priceKitchen", () => {
  it("prices an L of 10 by 8 feet, painted shaker, by hand", () => {
    // Base: sink 36, 12 beside the corner, and 15 + 15 around the range.
    const base = 4 * 560 + (36 + 12 + 15 + 15) * 28 + 2 * 240;
    // Above: 24 beside the corner unit, 36 over the fridge, 27 and 15 beside the range.
    const wall = 4 * 345 + (24 + 36 + 27 + 15) * 18;
    const corner = 2120 + 1110;
    expect([line("base", {}), line("wall", {}), line("corner", {})]).toEqual([base, wall, corner]);
    // 4 base, 4 wall and 2 corner boxes.
    expect(line("install", {})).toBe(1400 + 10 * 115);
  });

  it("raises the cabinets by the walnut factor and nothing else", () => {
    expect(price({ finish: "walnut" }).total - price().total).toBe(Math.round(cabinets * 0.28));
  });

  it("applies the finish on top of the door style", () => {
    const both = price({ door: "inset", finish: "oak" }).total - price().total;
    expect(Math.abs(both - cabinets * (1.18 * 1.12 - 1))).toBeLessThanOrEqual(1);
  });

  it("charges for three drawers and takes money off for open shelves", () => {
    const base = priceKitchen(DEFAULT_KITCHEN, prices);
    // One more bank of drawers: the bank itself, and three handles instead of one drawer and its doors.
    const withDrawers = priceKitchen({ ...DEFAULT_KITCHEN, swaps: ["back.base.0"] }, prices);
    expect(withDrawers.lines.find((l) => l.id === "base")!.amount - base.lines.find((l) => l.id === "base")!.amount).toBe(240);
    const withShelves = priceKitchen({ ...DEFAULT_KITCHEN, swaps: ["back.wall.0"] }, prices);
    expect(withShelves.total).toBeLessThan(base.total);
    // A name that points at no cabinet changes nothing.
    expect(priceKitchen({ ...DEFAULT_KITCHEN, swaps: ["back.base.99"] }, prices)).toEqual(base);
  });

  it("adds boxes and money for an island", () => {
    const without = priceKitchen({ ...DEFAULT_KITCHEN, island: 0 }, prices);
    const withIsland = priceKitchen(DEFAULT_KITCHEN, prices);
    // 72 inches: two boxes of 36 with finished backs, the first one with three drawers.
    expect(withIsland.lines.find((l) => l.id === "island")?.amount).toBe(2 * (560 + 36 * 28 + 330) + 240);
    expect(withIsland.total).toBeGreaterThan(without.total);
  });

  it("rounds the range to 50 dollars and keeps lines equal to the total", () => {
    for (const door of ["slab", "shaker", "beadboard", "inset"] as const) {
      const result = price({ door, finish: "oak", hardware: "bar", extras: ["crown", "softClose", "pantry"] });
      expect(result.low % 50).toBe(0);
      expect(result.high % 50).toBe(0);
      expect(result.lines.reduce((sum, l) => sum + l.amount, 0)).toBe(result.total);
      expect(result.low).toBeLessThan(result.total);
      expect(result.high).toBeGreaterThan(result.total);
    }
  });

  it("gives zero, never NaN or a negative price, for empty input", () => {
    const empty = { width: 0, depth: 0, side: 0, right: 0, front: 0 };
    expect(price({ sizes: empty })).toEqual({ low: 0, high: 0, total: 0, lines: [] });
    expect(price({ sizes: { ...empty, width: Number.NaN } }).total).toBe(0);
    expect(price({ island: Number.NaN }).total).toBe(price().total);
  });

  it("is fast enough to run on every click", () => {
    const start = performance.now();
    for (let i = 0; i < 100; i++) priceMovers(DEFAULT_KITCHEN, prices);
    expect((performance.now() - start) / 100).toBeLessThan(50);
  });
});

describe("priceMovers", () => {
  it("names what each choice costs, largest first, and skips what costs nothing", () => {
    const movers = priceMovers({ ...REFERENCE_KITCHEN, finish: "walnut", hardware: "bar", extras: ["softClose"] }, prices);
    expect(movers.map((m) => m.label)).toEqual(["Walnut finish", "Soft-close drawers", "Bar pulls"]);
    expect(priceMovers(REFERENCE_KITCHEN, prices)).toEqual([]);
  });
});

it("keeps the shop's cost under the price", () => {
  const { total, lines } = priceKitchen(DEFAULT_KITCHEN, prices);
  expect(costOf(lines, COST_SHARES)).toBeGreaterThan(total * 0.5);
  expect(costOf(lines, COST_SHARES)).toBeLessThan(total * 0.7);
});
