import { describe, expect, it } from "vitest";
import { DEFAULT_KITCHEN, type Kitchen, type Layout, type Sizes } from "@/lib/kitchen";
import { boxesOf, feet, fitToRoom, fitWidths, longestIsland, planKitchen, SIZE_LIMITS, type RunId } from "@/lib/layout";

const kitchen = (change: Partial<Omit<Kitchen, "sizes">> & { sizes?: Partial<Sizes> }): Kitchen => ({
  ...DEFAULT_KITCHEN,
  island: 0,
  ...change,
  sizes: { ...DEFAULT_KITCHEN.sizes, ...change.sizes },
});

describe("fitWidths", () => {
  it("fills every gap exactly with boxes of 12 to 36 inches and a strip under 3 inches", () => {
    for (let gap = 12; gap <= 240; gap++) {
      const { widths, filler } = fitWidths(gap);
      expect(widths.reduce((a, b) => a + b, 0) + filler).toBe(gap);
      expect(widths.every((w) => w >= 12 && w <= 36 && w % 3 === 0)).toBe(true);
      expect(filler).toBeLessThan(3);
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(3);
    }
  });

  it("does not put a box into a gap under 12 inches", () => {
    expect(fitWidths(11)).toEqual({ widths: [], filler: 11 });
    expect(fitWidths(Number.NaN)).toEqual({ widths: [], filler: 0 });
  });
});

describe("planKitchen", () => {
  it("covers each run from end to end without overlaps, for every layout and size", () => {
    for (const layout of Object.keys(SIZE_LIMITS) as Layout[]) {
      for (let width = SIZE_LIMITS[layout].width![0]; width <= 240; width += 7) {
        const plan = planKitchen(kitchen({ layout, sizes: { width, depth: 170, side: 97, right: 111, front: 84 }, extras: ["pantry"] }));
        expect(plan.problems).toEqual([]);
        for (const run of plan.runs) {
          // On the side walls the first 36 inches belong to the corner unit of the back wall.
          let at = run.id === "left" || run.id === "right" ? 36 : 0;
          for (const piece of run.base) {
            expect(piece.at).toBe(at);
            at += piece.width;
          }
          expect(at).toBe(run.length);
          let wallEnd = 0;
          for (const piece of run.wall) {
            expect(piece.at).toBeGreaterThanOrEqual(wallEnd);
            wallEnd = piece.at + piece.width;
          }
          expect(wallEnd).toBeLessThanOrEqual(run.length);
        }
      }
    }
  });

  it("counts a corner cabinet once, although it stands on two walls", () => {
    const corners = (layout: Layout) => boxesOf(planKitchen(kitchen({ layout }))).filter((box) => box.kind === "corner-base").length;
    expect([corners("straight"), corners("l"), corners("u"), corners("galley")]).toEqual([0, 1, 2, 0]);
  });

  it("keeps wall cabinets away from the sink and the range", () => {
    const plan = planKitchen(kitchen({ layout: "straight", sizes: { width: 200 } }));
    const open = plan.runs[0].base.filter((p) => (p.type === "box" && p.use === "sink") || (p.type === "appliance" && p.kind === "range"));
    expect(open).toHaveLength(2);
    for (const gap of open) {
      expect(plan.runs[0].wall.every((box) => box.at + box.width <= gap.at || box.at >= gap.at + gap.width)).toBe(true);
    }
  });

  it("says so when the fridge or the pantry does not fit", () => {
    const tight = planKitchen(kitchen({ sizes: { width: 100, side: 96 }, extras: ["pantry"] }));
    expect(tight.notes.some((note) => note.includes("fridge"))).toBe(true);
    const tiny = planKitchen(kitchen({ layout: "straight", sizes: { width: 96 }, extras: ["pantry"] }));
    expect(tiny.notes.some((note) => note.includes("pantry"))).toBe(true);
    expect(boxesOf(tiny).some((box) => box.kind === "tall")).toBe(false);
  });

  it("refuses sizes that cannot be built", () => {
    expect(planKitchen(kitchen({ sizes: { width: 60 } })).problems[0]).toContain("Back wall");
    expect(planKitchen(kitchen({ sizes: { side: 170, depth: 160 } })).problems[0]).toContain("longer than the room");
    expect(planKitchen(kitchen({ layout: "galley", sizes: { depth: 92 } })).problems).toHaveLength(1);
  });

  it("survives empty input", () => {
    const zero = { width: 0, depth: 0, side: 0, right: 0, front: 0 };
    expect(boxesOf(planKitchen(kitchen({ sizes: zero })))).toEqual([]);
    expect(boxesOf(planKitchen(kitchen({ sizes: { ...zero, width: Number.NaN } })))).toEqual([]);
  });
});

describe("the island", () => {
  it("keeps 42 inches to the cabinets and 36 to bare walls", () => {
    for (const layout of ["straight", "l", "u"] as Layout[]) {
      const sizes = { ...DEFAULT_KITCHEN.sizes, width: 228 };
      const length = longestIsland(layout, sizes);
      const { island } = planKitchen(kitchen({ layout, sizes, island: length }));
      const left = layout === "straight" ? 36 : 25.5 + 42;
      const right = layout === "u" ? 25.5 + 42 : 36;
      expect(island!.x).toBeGreaterThanOrEqual(left);
      expect(sizes.width - island!.x - length).toBeGreaterThanOrEqual(right);
      expect(island!.y).toBe(25.5 + 42);
      expect(sizes.depth - island!.y - 36).toBeGreaterThanOrEqual(36);
    }
  });

  it("is refused when the room is too small, and never fits a galley", () => {
    expect(planKitchen(kitchen({ island: 90 })).problems[0]).toContain("longest island");
    expect(planKitchen(kitchen({ island: 60, sizes: { depth: 130 } })).problems[0]).toContain("too small");
    expect(longestIsland("galley", DEFAULT_KITCHEN.sizes)).toBe(0);
    const fits: RunId[] = planKitchen(kitchen({ island: 72 })).runs.map((run) => run.id);
    expect(fits).toEqual(["back", "left"]);
  });
});

it("writes feet and inches the way a tape reads", () => {
  expect([feet(120), feet(126), feet(11)]).toEqual(["10′", "10′ 6″", "0′ 11″"]);
});

it("keeps every kitchen buildable when the customer switches the layout", () => {
  const extremes: Sizes[] = [
    { width: 0, depth: 0, side: 0, right: 0, front: 0 },
    { width: 360, depth: 100, side: 360, right: 360, front: 360 },
    { width: 96, depth: 288, side: 240, right: 72, front: 240 },
  ];
  for (const sizes of extremes) {
    for (const layout of Object.keys(SIZE_LIMITS) as Layout[]) {
      expect(planKitchen(fitToRoom(kitchen({ layout, sizes, island: 120 }))).problems).toEqual([]);
    }
  }
});
