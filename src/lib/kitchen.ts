import { z } from "zod";

// What a customer can choose. Every other file takes its lists from here.

export const LAYOUTS = {
  straight: { name: "Straight", note: "One wall" },
  l: { name: "L-shape", note: "Two walls that meet" },
  u: { name: "U-shape", note: "Three walls" },
  galley: { name: "Galley", note: "Two walls, face to face" },
} as const;

export const DOORS = {
  slab: { name: "Slab", note: "One flat panel" },
  shaker: { name: "Shaker", note: "A flat panel in a square frame" },
  beadboard: { name: "Beadboard", note: "Narrow vertical grooves" },
  inset: { name: "Inset", note: "The door sits inside the frame" },
} as const;

/** `tone` fills the doors in the elevation, `edge` draws their lines. */
export const FINISHES = {
  chalk: { name: "Chalk", kind: "painted", tone: "#f4f5f6", edge: "#9ba1a9" },
  fog: { name: "Fog", kind: "painted", tone: "#cdd2d7", edge: "#828991" },
  sage: { name: "Sage", kind: "painted", tone: "#a9b7a4", edge: "#66745f" },
  pine: { name: "Pine", kind: "painted", tone: "#3f5a4a", edge: "#1f3127" },
  harbor: { name: "Harbor", kind: "painted", tone: "#42566b", edge: "#223140" },
  soot: { name: "Soot", kind: "painted", tone: "#3b3e43", edge: "#191b1e" },
  oak: { name: "Natural oak", kind: "oak", tone: "#d2b48a", edge: "#8f7048" },
  walnut: { name: "Walnut", kind: "walnut", tone: "#7a5640", edge: "#452d1f" },
} as const;

export const HARDWARE = {
  knob: { name: "Knobs", note: "One per door or drawer" },
  cup: { name: "Cup pulls", note: "Half-round, steel" },
  bar: { name: "Bar pulls", note: "Straight, 6 inches" },
  push: { name: "Push to open", note: "No handle at all" },
} as const;

export const EXTRAS = {
  pantry: { name: "Tall pantry", note: "24 inches wide, floor to top" },
  crown: { name: "Crown molding", note: "Along the wall cabinets" },
  softClose: { name: "Soft-close drawers", note: "Every drawer" },
} as const;

export type Layout = keyof typeof LAYOUTS;
export type Door = keyof typeof DOORS;
export type Finish = keyof typeof FINISHES;
export type FinishKind = (typeof FINISHES)[Finish]["kind"];
export type Hardware = keyof typeof HARDWARE;
export type Extra = keyof typeof EXTRAS;

/** All sizes are whole inches. `side` is used by L and U, `right` by U, `front` by the galley. */
export type Sizes = { width: number; depth: number; side: number; right: number; front: number };

export type Kitchen = {
  layout: Layout;
  sizes: Sizes;
  /** Length of the island in inches; 0 means no island. */
  island: number;
  door: Door;
  finish: Finish;
  hardware: Hardware;
  extras: Extra[];
  /** Cabinets the customer changed by hand, such as `back.base.2`: doors to drawers, or a wall cabinet to open shelves. */
  swaps: string[];
};

export const DEFAULT_KITCHEN: Kitchen = {
  layout: "l",
  sizes: { width: 180, depth: 168, side: 126, right: 108, front: 120 },
  island: 72,
  door: "shaker",
  finish: "harbor",
  hardware: "bar",
  extras: ["softClose"],
  swaps: [],
};

const keysOf = <T extends object>(list: T) => Object.keys(list) as [keyof T & string, ...(keyof T & string)[]];
const inches = z.coerce.number().int().min(0).max(360);

export const sizesSchema = z.object({ width: inches, depth: inches, side: inches, right: inches, front: inches });

export const kitchenSchema = z.object({
  layout: z.enum(keysOf(LAYOUTS)),
  sizes: sizesSchema,
  island: inches,
  door: z.enum(keysOf(DOORS)),
  finish: z.enum(keysOf(FINISHES)),
  hardware: z.enum(keysOf(HARDWARE)),
  extras: z.array(z.enum(keysOf(EXTRAS))).max(3).refine((list) => new Set(list).size === list.length, "Each extra once"),
  swaps: z.array(z.string().regex(/^(back|left|right|front|island)\.(base|wall)\.\d{1,2}$/)).max(40),
});

/** The kitchen travels between pages in the address, so a customer can save or send the link. */
export function kitchenToQuery({ sizes, extras, swaps, ...choices }: Kitchen): string {
  return new URLSearchParams({
    ...Object.fromEntries(Object.entries({ ...choices, ...sizes }).map(([key, value]) => [key, String(value)])),
    extras: extras.join("."),
    swaps: swaps.join(" "),
  }).toString();
}

export type Query = Record<string, string | string[] | undefined>;

/** Null when the address holds no kitchen, or one that somebody edited into nonsense. */
export function kitchenFromQuery({ width, depth, side, right, front, extras, swaps, ...choices }: Query): Kitchen | null {
  const parsed = kitchenSchema.safeParse({
    ...choices,
    sizes: { width, depth, side, right, front },
    extras: typeof extras === "string" && extras ? extras.split(".") : [],
    swaps: typeof swaps === "string" && swaps ? swaps.split(" ") : [],
  });
  return parsed.success ? parsed.data : null;
}
