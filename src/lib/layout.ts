import type { Kitchen, Layout, Sizes } from "./kitchen";

// Turns wall lengths into cabinets. The price, the plan and the elevation all read this one result,
// so a box that is drawn is always a box that is paid for.

export const BASE_DEPTH = 24;
export const COUNTER_DEPTH = 25.5;
export const WALL_DEPTH = 12;
export const ISLAND_DEPTH = 36;
/** Room to stand and open a door between two rows of cabinets. */
export const WORK_AISLE = 42;
/** Room to walk between the island and a bare wall. */
export const WALK_AISLE = 36;

const CORNER = 36;
const WALL_CORNER = 24;
const SINK = 36;
const RANGE = 30;
const FRIDGE = 36;
const DISHWASHER = 24;
const PANTRY = 24;
const NARROWEST = 12;
const WIDEST = 36;
const STEP = 3;

export type BoxKind = "base" | "wall" | "corner-base" | "corner-wall" | "tall" | "island";
type Slot = {
  /** Where it starts along its run, in inches. */
  at: number;
  width: number;
};
export type Box = Slot & {
  type: "box";
  kind: BoxKind;
  use?: "sink" | "fridge-top";
  /** A box with neither doors nor drawers is a set of open shelves. */
  doors: number;
  drawers: number;
  /** Name for `Kitchen.swaps`. Only cabinets the customer may change have one. */
  swapId?: string;
};
export type Appliance = Slot & { type: "appliance"; kind: "range" | "fridge" | "dishwasher" };
export type Filler = Slot & { type: "filler" };
export type Piece = Box | Appliance | Filler;

export type RunId = "back" | "left" | "right" | "front";
export type Run = { id: RunId; length: number; base: Piece[]; wall: Piece[] };
export type Island = { x: number; y: number; length: number; boxes: Box[] };
export type Plan = { room: { width: number; depth: number }; runs: Run[]; island: Island | null; notes: string[]; problems: string[] };

export type SizeKey = keyof Sizes;
export const SIZE_NAMES: Record<SizeKey, string> = {
  width: "Back wall",
  depth: "Room depth",
  side: "Left wall cabinets",
  right: "Right wall cabinets",
  front: "Facing wall cabinets",
};

/** The sizes each layout asks for, with the shortest and longest we build. */
export const SIZE_LIMITS: Record<Layout, Partial<Record<SizeKey, [min: number, max: number]>>> = {
  straight: { width: [96, 240], depth: [84, 288] },
  l: { width: [96, 240], depth: [96, 288], side: [72, 240] },
  u: { width: [114, 240], depth: [96, 288], side: [72, 240], right: [72, 240] },
  galley: { width: [84, 240], depth: [93, 180], front: [72, 240] },
};

export function feet(inches: number): string {
  const whole = Math.floor(inches / 12);
  const rest = inches - whole * 12;
  return rest ? `${whole}′ ${rest}″` : `${whole}′`;
}

/** Fills a gap with as few boxes as possible, all close to one width. What is left over becomes a filler strip. */
export function fitWidths(gap: number): { widths: number[]; filler: number } {
  if (!(gap >= NARROWEST)) return { widths: [], filler: Math.max(0, gap || 0) };
  const steps = Math.floor(gap / STEP);
  const count = Math.ceil((steps * STEP) / WIDEST);
  const each = Math.floor(steps / count);
  const wider = steps % count;
  const widths = Array.from({ length: count }, (_, i) => (each + (i < wider ? 1 : 0)) * STEP);
  return { widths, filler: gap - steps * STEP };
}

/** Splits free length into two gaps, so an appliance has a counter on both sides where the wall allows it. */
function halves(free: number): [number, number] {
  if (free < NARROWEST * 2) return [free, 0];
  const first = Math.floor(free / 2 / STEP) * STEP;
  return [first, free - first];
}

const doorsFor = (width: number) => (width >= 24 ? 2 : 1);

type Part = { gap: number } | { piece: Omit<Box, "at"> | Omit<Appliance, "at"> };

const box = (kind: BoxKind, width: number, doors: number, drawers: number, use?: Box["use"]): Part => ({
  piece: { type: "box", kind, width, doors, drawers, use },
});
const appliance = (kind: Appliance["kind"], width: number): Part => ({ piece: { type: "appliance", kind, width } });
const corner = () => box("corner-base", CORNER, 2, 0);

/** Lays parts one after another. A cabinet next to the range is a bank of drawers: that is where pans go. */
function layBase(parts: Part[]): Piece[] {
  const pieces: Piece[] = [];
  let at = 0;
  const add = (piece: Omit<Box, "at"> | Omit<Appliance, "at"> | Omit<Filler, "at">) => {
    pieces.push({ ...piece, at } as Piece);
    at += piece.width;
  };
  for (const part of parts) {
    if ("piece" in part) {
      add(part.piece);
      continue;
    }
    const { widths, filler } = fitWidths(part.gap);
    for (const width of widths) add({ type: "box", kind: "base", width, doors: doorsFor(width), drawers: 1 });
    if (filler) add({ type: "filler", width: filler });
  }
  return pieces.map((piece, i) => {
    const besideRange = [pieces[i - 1], pieces[i + 1]].some((p) => p?.type === "appliance" && p.kind === "range");
    return besideRange && piece.type === "box" && piece.kind === "base" ? { ...piece, doors: 0, drawers: 3 } : piece;
  });
}

/** Wall cabinets go above the base run, except over the sink (window), the range (hood) and the pantry. */
function layWall(base: Piece[], corners: { start: boolean; end: boolean }, length: number): Piece[] {
  const pieces: Piece[] = [];
  let from = 0;
  if (corners.start) {
    pieces.push({ type: "box", kind: "corner-wall", at: 0, width: WALL_CORNER, doors: 1, drawers: 0 });
    from = WALL_CORNER;
  }
  const last = corners.end ? length - WALL_CORNER : length;
  const fill = (to: number) => {
    let at = from;
    for (const width of fitWidths(to - from).widths) {
      pieces.push({ type: "box", kind: "wall", at, width, doors: doorsFor(width), drawers: 0 });
      at += width;
    }
  };
  for (const piece of base) {
    const isFridge = piece.type === "appliance" && piece.kind === "fridge";
    const staysOpen =
      isFridge || (piece.type === "appliance" && piece.kind === "range") || (piece.type === "box" && (piece.use === "sink" || piece.kind === "tall"));
    if (!staysOpen) continue;
    fill(piece.at);
    if (isFridge) pieces.push({ type: "box", kind: "wall", use: "fridge-top", at: piece.at, width: piece.width, doors: 2, drawers: 0 });
    from = piece.at + piece.width;
  }
  fill(last);
  if (corners.end) pieces.push({ type: "box", kind: "corner-wall", at: last, width: WALL_CORNER, doors: 1, drawers: 0 });
  return pieces;
}

const number = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0);
const widthOf = (parts: Part[]) => parts.reduce((sum, part) => sum + ("piece" in part ? part.piece.width : part.gap), 0);

type RunBrief = {
  id: RunId;
  length: number;
  startCorner?: boolean;
  endCorner?: boolean;
  sink?: boolean;
  range?: boolean;
};

export function planKitchen(kitchen: Pick<Kitchen, "layout" | "sizes" | "island" | "extras" | "swaps">): Plan {
  const { layout } = kitchen;
  const sizes = Object.fromEntries(Object.entries(kitchen.sizes).map(([key, n]) => [key, number(n)])) as Sizes;
  const room = { width: sizes.width, depth: sizes.depth };
  const notes: string[] = [];
  const problems = sizeProblems(layout, sizes);

  const briefs: Record<Layout, RunBrief[]> = {
    straight: [{ id: "back", length: sizes.width, sink: true, range: true }],
    l: [
      { id: "back", length: sizes.width, startCorner: true, sink: true },
      { id: "left", length: sizes.side, startCorner: true, range: true },
    ],
    u: [
      { id: "back", length: sizes.width, startCorner: true, endCorner: true, sink: true },
      { id: "left", length: sizes.side, startCorner: true, range: true },
      { id: "right", length: sizes.right, startCorner: true },
    ],
    galley: [
      { id: "back", length: sizes.width, sink: true },
      { id: "front", length: sizes.front, range: true },
    ],
  };

  // The dishwasher, the fridge and the pantry take the first run with room for them.
  const free = new Map(
    briefs[layout].map((run) => {
      // A corner cabinet stands on two walls but is one box: the side walls only keep its place free.
      const fixed = (run.startCorner ? CORNER : 0) + (run.endCorner ? CORNER : 0) + (run.sink ? SINK : 0) + (run.range ? RANGE : 0);
      return [run.id, run.length - fixed];
    }),
  );
  const claim = (order: RunId[], width: number): RunId | undefined => {
    const id = order.find((candidate) => (free.get(candidate) ?? -1) >= width);
    if (id) free.set(id, free.get(id)! - width);
    return id;
  };
  const fridgeRun = claim(["right", "front", "left", "back"], FRIDGE);
  const dishwasherRun = claim(["back"], DISHWASHER);
  const pantryRun = kitchen.extras.includes("pantry")
    ? claim([...(fridgeRun ? [fridgeRun] : []), "right", "front", "left", "back"], PANTRY)
    : undefined;
  if (!problems.length) {
    if (!fridgeRun) notes.push("The fridge does not fit in these runs. We find a place for it at the measure visit.");
    if (!dishwasherRun) notes.push("There is no room for a dishwasher beside the sink.");
    if (kitchen.extras.includes("pantry") && !pantryRun) notes.push("The tall pantry does not fit, so it is not in the price.");
  }

  const runs = briefs[layout].map((brief): Run => {
    const spare = free.get(brief.id)!;
    if (spare < 0) return { id: brief.id, length: brief.length, base: [], wall: [] };
    const [before, after] = halves(spare);
    const middle: Part[] = [];
    if (brief.sink) middle.push(box("base", SINK, 2, 0, "sink"));
    if (dishwasherRun === brief.id) middle.push(appliance("dishwasher", DISHWASHER));
    // On a straight wall the sink and the range need a counter between them.
    const between = brief.sink && brief.range;
    if (between) middle.push({ gap: after });
    if (brief.range) middle.push(appliance("range", RANGE));
    const tail: Part[] = [];
    if (pantryRun === brief.id) tail.push(box("tall", PANTRY, 2, 0));
    if (fridgeRun === brief.id) tail.push(appliance("fridge", FRIDGE));
    if (brief.endCorner) tail.push(corner());

    const parts = [...(brief.startCorner ? [corner()] : []), { gap: before }, ...middle, ...(between ? [] : [{ gap: after }]), ...tail];
    const base = layBase(parts);
    const wall = layWall(base, { start: !!brief.startCorner, end: !!brief.endCorner }, widthOf(parts));
    // The back wall already holds the corner cabinets; on the side walls they would be counted twice.
    const isSide = brief.id === "left" || brief.id === "right";
    const once = (pieces: Piece[]) => (isSide ? pieces.filter((p) => !(p.type === "box" && p.kind.startsWith("corner"))) : pieces);
    return {
      id: brief.id,
      length: brief.length,
      base: applySwaps(once(base), `${brief.id}.base`, kitchen.swaps),
      wall: applySwaps(once(wall), `${brief.id}.wall`, kitchen.swaps),
    };
  });

  const island = placeIsland(layout, sizes, number(kitchen.island), problems);
  if (island) island.boxes = applySwaps(island.boxes, "island.base", kitchen.swaps);
  return { room, runs, island, notes, problems };
}

/**
 * Gives every plain cabinet a name by its place in the run, and changes the ones the customer picked:
 * a base cabinet switches between doors and three drawers, a wall cabinet between doors and open shelves.
 */
function applySwaps<P extends Piece>(pieces: P[], prefix: string, swaps: string[]): P[] {
  let place = 0;
  return pieces.map((piece) => {
    if (piece.type !== "box" || piece.use || !["base", "wall", "island"].includes(piece.kind)) return piece;
    const swapId = `${prefix}.${place++}`;
    if (!swaps.includes(swapId)) return { ...piece, swapId };
    if (piece.kind === "wall") return { ...piece, swapId, doors: 0 };
    return piece.drawers === 3 ? { ...piece, swapId, doors: doorsFor(piece.width), drawers: 1 } : { ...piece, swapId, doors: 0, drawers: 3 };
  });
}

function sizeProblems(layout: Layout, sizes: Sizes): string[] {
  const problems: string[] = [];
  for (const [key, [min, max]] of Object.entries(SIZE_LIMITS[layout]) as [SizeKey, [number, number]][]) {
    if (sizes[key] < min || sizes[key] > max) problems.push(`${SIZE_NAMES[key]}: from ${feet(min)} to ${feet(max)}.`);
  }
  if (problems.length) return problems;
  const sides: SizeKey[] = layout === "u" ? ["side", "right"] : layout === "l" ? ["side"] : [];
  for (const key of sides) {
    if (sizes[key] > sizes.depth) problems.push(`${SIZE_NAMES[key]} are longer than the room, which is ${feet(sizes.depth)} deep.`);
  }
  if (layout === "galley" && sizes.front > sizes.width) problems.push(`${SIZE_NAMES.front} are longer than the back wall.`);
  return problems;
}

/** The longest island with a safe aisle on every side; 0 when none fits. */
export function longestIsland(layout: Layout, sizes: Sizes): number {
  if (layout === "galley") return 0;
  if (sizes.depth < COUNTER_DEPTH + WORK_AISLE + ISLAND_DEPTH + WALK_AISLE) return 0;
  const left = layout === "straight" ? WALK_AISLE : COUNTER_DEPTH + WORK_AISLE;
  const right = layout === "u" ? COUNTER_DEPTH + WORK_AISLE : WALK_AISLE;
  const longest = Math.min(120, Math.floor((sizes.width - left - right) / STEP) * STEP);
  return longest >= 48 ? longest : 0;
}

/** Makes a kitchen legal after a change of layout: sizes go inside their limits and the island keeps safe aisles. */
export function fitToRoom(kitchen: Kitchen): Kitchen {
  const { layout } = kitchen;
  const sizes = { ...kitchen.sizes };
  for (const [key, [min, max]] of Object.entries(SIZE_LIMITS[layout]) as [SizeKey, [number, number]][]) {
    sizes[key] = Math.min(max, Math.max(min, number(sizes[key])));
  }
  if (layout === "l" || layout === "u") sizes.side = Math.min(sizes.side, sizes.depth);
  if (layout === "u") sizes.right = Math.min(sizes.right, sizes.depth);
  if (layout === "galley") sizes.front = Math.min(sizes.front, sizes.width);
  return withIsland({ ...kitchen, sizes }, kitchen.island);
}

/** Sets the island, shortened when the aisles need the room. */
export const withIsland = (kitchen: Kitchen, length: number): Kitchen => ({
  ...kitchen,
  island: Math.min(length, longestIsland(kitchen.layout, kitchen.sizes)),
});

function placeIsland(layout: Layout, sizes: Sizes, length: number, problems: string[]): Island | null {
  if (!length || problems.length) return null;
  const longest = longestIsland(layout, sizes);
  if (length > longest) {
    problems.push(longest ? `The longest island for this room is ${feet(longest)}.` : "This room is too small for an island with safe aisles.");
    return null;
  }
  if (length < 48) {
    problems.push(`The shortest island is ${feet(48)}.`);
    return null;
  }
  const left = layout === "straight" ? 0 : COUNTER_DEPTH;
  const right = layout === "u" ? COUNTER_DEPTH : 0;
  const leftAisle = layout === "straight" ? WALK_AISLE : WORK_AISLE;
  const rightAisle = layout === "u" ? WORK_AISLE : WALK_AISLE;
  // What is left after the two safe aisles is shared evenly.
  const spare = sizes.width - left - right - leftAisle - rightAisle - length;
  let at = 0;
  const boxes = fitWidths(length).widths.map((width, i): Box => {
    const placed: Box = { type: "box", kind: "island", at, width, doors: i === 0 ? 0 : doorsFor(width), drawers: i === 0 ? 3 : 1 };
    at += width;
    return placed;
  });
  return { x: left + leftAisle + Math.floor(spare / 2), y: COUNTER_DEPTH + WORK_AISLE, length, boxes };
}

export const boxesOf = (plan: Plan): Box[] => [
  ...plan.runs.flatMap((run) => [...run.base, ...run.wall]).filter((piece): piece is Box => piece.type === "box"),
  ...(plan.island?.boxes ?? []),
];
