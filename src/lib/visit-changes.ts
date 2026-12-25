import type { Kitchen } from "./kitchen";
import { feet, planKitchen, SIZE_LIMITS, SIZE_NAMES, type SizeKey } from "./layout";
import { priceKitchen, type Estimate, type LineId, type Prices } from "./price";

// What the measuring visit changed, and what every change does to the price.

export type ChangeId = SizeKey | "island";
export type VisitChange = { id: ChangeId; label: string; designed: string; measured: string };

/** One step of the price between the design and the measured kitchen. */
export type PriceStep = VisitChange & {
  isOn: boolean;
  from: number;
  /** For a change that is switched off this is where the price would go with it. */
  to: number;
  /** The price lines this change touches. */
  lines: LineId[];
  /** False when the kitchen could not be built with this change switched the other way. */
  canSwitch: boolean;
};

const lengthOf = (kitchen: Kitchen, id: ChangeId) => (id === "island" ? kitchen.island : kitchen.sizes[id]);

/** The island comes first: it often has to get shorter before a shorter wall fits. */
export function visitChanges(designed: Kitchen, measured: Kitchen): VisitChange[] {
  const ids = ["island", ...(Object.keys(SIZE_LIMITS[designed.layout]) as SizeKey[])] as const;
  return ids
    .filter((id) => lengthOf(designed, id) !== lengthOf(measured, id))
    .map((id) => ({
      id,
      label: id === "island" ? "Island" : SIZE_NAMES[id],
      designed: feet(lengthOf(designed, id)),
      measured: feet(lengthOf(measured, id)),
    }));
}

/** The customer's kitchen with only some of the measured sizes in it. */
export function withChanges(designed: Kitchen, measured: Kitchen, ids: ChangeId[]): Kitchen {
  const kitchen = { ...designed, sizes: { ...designed.sizes } };
  for (const id of ids) {
    if (id === "island") kitchen.island = measured.island;
    else kitchen.sizes[id] = measured.sizes[id];
  }
  return kitchen;
}

/** Puts the changes in one after another, each priced with the price book of the quote. */
export function priceSteps(designed: Kitchen, measured: Kitchen, prices: Prices, off: ChangeId[]): PriceStep[] {
  const changes = visitChanges(designed, measured);
  const on = changes.map((change) => change.id).filter((id) => !off.includes(id));
  const canBuild = (ids: ChangeId[]) => planKitchen(withChanges(designed, measured, ids)).problems.length === 0;
  const priceWith = (ids: ChangeId[]) => priceKitchen(withChanges(designed, measured, ids), prices);

  const applied: ChangeId[] = [];
  let before = priceWith([]);
  return changes.map((change) => {
    const isOn = on.includes(change.id);
    const after = priceWith([...applied, change.id]);
    const step: PriceStep = {
      ...change,
      isOn,
      from: before.total,
      to: after.total,
      lines: changedLines(before, after),
      canSwitch: canBuild(isOn ? on.filter((id) => id !== change.id) : [...on, change.id]),
    };
    if (isOn) {
      applied.push(change.id);
      before = after;
    }
    return step;
  });
}

const amountIn = ({ lines }: Estimate, id: LineId) => lines.find((line) => line.id === id)?.amount ?? 0;
const lineIds = (a: Estimate, b: Estimate) => [...new Set([...a.lines, ...b.lines].map((line) => line.id))];
const changedLines = (a: Estimate, b: Estimate) => lineIds(a, b).filter((id) => amountIn(a, id) !== amountIn(b, id));
