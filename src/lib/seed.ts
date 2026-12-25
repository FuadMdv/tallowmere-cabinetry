import type { Kitchen, Sizes } from "./kitchen";
import { priceKitchen, type Prices } from "./price";
import { bookOn, type PriceBook } from "./price-books";
import type { Quote, Status } from "./quotes";
import { pastYear } from "./seed-year";
import type { VisitTime } from "./visits";

const FIRST_PRICES: Prices = {
  baseBox: 520, baseInch: 26, wallBox: 325, wallInch: 17, drawerBank: 210, openShelf: 60, cornerBase: 1980, cornerWall: 1050, tall: 2900, islandBack: 310,
  slab: 0.95, shaker: 1, beadboard: 1.08, inset: 1.18,
  painted: 1, oak: 1.1, walnut: 1.25,
  knob: 8, cup: 13, bar: 17, push: 24, crownFoot: 22, softCloseDrawer: 30,
  installVisit: 1300, installBox: 110,
};

export const SEED_BOOKS: PriceBook[] = [
  { version: "2026-1", startsOn: "2026-01-05", note: "First price book", prices: FIRST_PRICES },
  { version: "2026-2", startsOn: "2026-08-03", note: "Hardwood and plywood went up", prices: { ...FIRST_PRICES, baseBox: 540, baseInch: 27, wallBox: 335, cornerBase: 2050, tall: 2990, walnut: 1.28 } },
  { version: "2027-1", startsOn: "2027-01-04", note: "New year: oak, inset labor and install", prices: { ...FIRST_PRICES, baseBox: 560, baseInch: 28, wallBox: 345, wallInch: 18, drawerBank: 240, openShelf: 70, cornerBase: 2120, cornerWall: 1110, tall: 3100, islandBack: 330, oak: 1.12, walnut: 1.28, knob: 9, cup: 14, bar: 18, push: 26, crownFoot: 24, softCloseDrawer: 32, installVisit: 1400, installBox: 115 } },
];

export type SeedQuote = {
  created: string;
  name: string;
  area: string;
  note?: string;
  kitchen: Omit<Kitchen, "sizes" | "swaps"> & { sizes: Partial<Sizes>; swaps?: string[] };
  status: Status;
  visit?: [date: string, time: VisitTime];
  measured?: { on: string; sizes: Partial<Sizes>; island?: number };
  sent?: string;
  closed?: string;
  lostReason?: string;
};

// Oldest first, because the ids follow this order.
const SEEDS: SeedQuote[] = [
  { created: "2026-11-09", name: "Asha Kapoor", area: "Alder Street, Northside", status: "won", closed: "2026-12-14", visit: ["2026-11-18", "09:00"], measured: { on: "2026-11-18", sizes: { width: 190 } }, sent: "2026-11-23", kitchen: { layout: "l", sizes: { width: 192, depth: 180, side: 132 }, island: 84, door: "inset", finish: "sage", hardware: "cup", extras: ["pantry", "crown", "softClose"] } },
  { created: "2026-11-13", name: "Glenn Whitlock", area: "Quarry Road, Westbrook", status: "lost", closed: "2026-12-02", lostReason: "Chose stock cabinets", kitchen: { layout: "galley", sizes: { width: 120, depth: 104, front: 108 }, island: 0, door: "slab", finish: "chalk", hardware: "bar", extras: [] } },
  { created: "2026-11-20", name: "Teresa Lindqvist", area: "Orchard Lane, Hillcrest", status: "won", closed: "2026-12-21", visit: ["2026-12-01", "11:30"], measured: { on: "2026-12-01", sizes: { side: 113 } }, sent: "2026-12-07", kitchen: { layout: "l", sizes: { width: 156, depth: 150, side: 114 }, island: 0, door: "shaker", finish: "pine", hardware: "knob", extras: ["softClose"] } },
  { created: "2026-12-01", name: "Walter Quinn", area: "Canal Street, Old Mill", status: "sent", visit: ["2026-12-14", "09:00"], measured: { on: "2026-12-14", sizes: { width: 207, side: 143 } }, sent: "2026-12-28", kitchen: { layout: "u", sizes: { width: 210, depth: 186, side: 144, right: 120 }, island: 0, door: "shaker", finish: "oak", hardware: "bar", extras: ["pantry", "softClose"], swaps: ["back.wall.0"] } },
  { created: "2026-12-03", name: "Hannah Osei", area: "Fifth Avenue, Riverside", status: "sent", visit: ["2026-12-16", "14:00"], measured: { on: "2026-12-16", sizes: { width: 175 } }, sent: "2027-01-04", kitchen: { layout: "l", sizes: { width: 174, depth: 162, side: 120 }, island: 66, door: "slab", finish: "walnut", hardware: "push", extras: ["softClose"] } },
  { created: "2026-12-08", name: "Ray Castellano", area: "Depot Street, Union Park", status: "measured", visit: ["2027-01-04", "09:00"], measured: { on: "2027-01-04", sizes: { width: 142, front: 118 } }, kitchen: { layout: "galley", sizes: { width: 144, depth: 110, front: 120 }, island: 0, door: "shaker", finish: "harbor", hardware: "cup", extras: ["crown"], swaps: ["back.base.0", "back.wall.0"] } },
  { created: "2026-12-10", name: "Joanna Pike", area: "Linden Road, Hillcrest", status: "measured", visit: ["2027-01-05", "11:30"], measured: { on: "2027-01-05", sizes: { width: 216, side: 143, right: 141 }, island: 81 }, note: "Two ovens. The dog stays in the yard.", kitchen: { layout: "u", sizes: { width: 222, depth: 198, side: 150, right: 132 }, island: 84, door: "inset", finish: "chalk", hardware: "knob", extras: ["pantry", "crown", "softClose"] } },
  { created: "2026-12-15", name: "Devon Marsh", area: "Tanner Street, Old Mill", status: "deposit", visit: ["2027-01-05", "14:00"], kitchen: { layout: "straight", sizes: { width: 162, depth: 150 }, island: 72, door: "slab", finish: "oak", hardware: "push", extras: [] } },
  { created: "2026-12-17", name: "Alice Fontaine", area: "Bridge Street, Riverside", status: "deposit", visit: ["2027-01-06", "11:30"], note: "The back wall has a chimney near the window.", kitchen: { layout: "l", sizes: { width: 168, depth: 156, side: 120 }, island: 60, door: "beadboard", finish: "fog", hardware: "cup", extras: ["crown"] } },
  { created: "2026-12-21", name: "Samir Haddad", area: "Elm Court, Westbrook", status: "deposit", visit: ["2027-01-06", "14:00"], kitchen: { layout: "u", sizes: { width: 168, depth: 144, side: 126, right: 108 }, island: 0, door: "shaker", finish: "soot", hardware: "bar", extras: ["softClose"] } },
  { created: "2026-12-22", name: "Lorna Beckett", area: "Garden Street, Northside", status: "deposit", visit: ["2027-01-07", "09:00"], kitchen: { layout: "galley", sizes: { width: 132, depth: 102, front: 114 }, island: 0, door: "shaker", finish: "sage", hardware: "knob", extras: [] } },
  { created: "2026-12-28", name: "Theo Nakamura", area: "Mason Road, Union Park", status: "new", kitchen: { layout: "straight", sizes: { width: 144, depth: 132 }, island: 0, door: "slab", finish: "walnut", hardware: "push", extras: ["pantry"] } },
  { created: "2027-01-02", name: "Colleen Avery", area: "Foundry Street, Old Mill", status: "deposit", visit: ["2027-01-08", "11:30"], note: "Third floor, no elevator.", kitchen: { layout: "l", sizes: { width: 150, depth: 138, side: 108 }, island: 0, door: "inset", finish: "pine", hardware: "cup", extras: ["crown", "softClose"] } },
  { created: "2027-01-04", name: "Bruno Salgado", area: "Prospect Lane, Hillcrest", status: "deposit", visit: ["2027-01-12", "09:00"], kitchen: { layout: "l", sizes: { width: 204, depth: 192, side: 138 }, island: 96, door: "shaker", finish: "oak", hardware: "bar", extras: ["pantry", "softClose"] } },
  { created: "2027-01-05", name: "Ingrid Hollis", area: "Station Road, Northside", status: "new", kitchen: { layout: "u", sizes: { width: 156, depth: 150, side: 120, right: 108 }, island: 0, door: "beadboard", finish: "chalk", hardware: "knob", extras: ["crown"] } },
  { created: "2027-01-06", name: "Peter Vance", area: "Lock Street, Riverside", status: "new", kitchen: { layout: "l", sizes: { width: 186, depth: 174, side: 126 }, island: 72, door: "shaker", finish: "harbor", hardware: "bar", extras: ["softClose"] } },
];

const NO_SIZES: Sizes = { width: 0, depth: 0, side: 0, right: 0, front: 0 };

const FIRST_ID = 1001;

/** The quotes of today's work, written by hand. */
export const seedQuotes = (): Quote[] => SEEDS.map((seed, i) => toQuote(seed, `Q-${FIRST_ID + i}`));

/** The same quotes after a year of closed ones, for the chart of the office home. */
export function yearOfQuotes(): Quote[] {
  const past = pastYear(SEEDS);
  return [...past.map((seed, i) => toQuote(seed, `Q-${FIRST_ID - past.length + i}`)), ...seedQuotes()];
}

function toQuote(seed: SeedQuote, id: string): Quote {
  const kitchen: Kitchen = { swaps: [], ...seed.kitchen, sizes: { ...NO_SIZES, ...seed.kitchen.sizes } };
  const book = bookOn(SEED_BOOKS, seed.created);
  const paidOn = seed.visit ? seed.created : null;
  const measured = seed.measured && { ...kitchen, sizes: { ...kitchen.sizes, ...seed.measured.sizes }, island: seed.measured.island ?? kitchen.island };
  return {
    id,
    key: `sample-${id.toLowerCase()}`,
    createdOn: seed.created,
    contact: { name: seed.name, email: `${seed.name.toLowerCase().replace(/[^a-z]+/g, ".")}@mail.example`, area: seed.area, note: seed.note ?? "" },
    kitchen,
    bookVersion: book.version,
    estimate: priceKitchen(kitchen, book.prices),
    status: seed.status,
    visit: seed.visit ? { date: seed.visit[0], time: seed.visit[1], heldUntil: null } : null,
    deposit: { status: paidOn ? "paid" : "none", sessionId: paidOn && `sample_${id}`, paymentIntent: null, paidOn },
    final: measured && seed.measured ? { kitchen: measured, price: priceKitchen(measured, book.prices), measuredOn: seed.measured.on, sentOn: seed.sent ?? null } : null,
    closedOn: seed.closed ?? null,
    extraPayment: null,
    log: [
      { on: seed.created, text: "Quote made on the website" },
      ...(paidOn ? [{ on: paidOn, text: "Deposit paid, visit booked" }] : []),
      ...(seed.measured ? [{ on: seed.measured.on, text: "Room measured" }] : []),
      ...(seed.sent ? [{ on: seed.sent, text: "Final quote sent" }] : []),
      ...(seed.closed ? [{ on: seed.closed, text: seed.status === "won" ? "Customer said yes" : `Closed: ${seed.lostReason}` }] : []),
    ],
  };
}
