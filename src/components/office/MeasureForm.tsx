"use client";

import { Check } from "lucide-react";
import { SizeField } from "@/components/configurator/SizeField";
import type { Kitchen } from "@/lib/kitchen";
import { feet, planKitchen, SIZE_LIMITS, SIZE_NAMES, withIsland, type SizeKey } from "@/lib/layout";
import { useAction } from "./useAction";

type MeasureFormProps = {
  quoteId: string;
  /** The customer's design. */
  kitchen: Kitchen;
  /** The same kitchen with the sizes typed so far. The page keeps it, because its plan follows the typing. */
  measured: Kitchen;
  onChange: (measured: Kitchen) => void;
  onDone: () => void;
};

/** The sizes from the tape. It shows no prices, because the measurer uses it too. */
export function MeasureForm({ quoteId, kitchen, measured, onChange, onDone }: MeasureFormProps) {
  const { act, error, isBusy } = useAction(quoteId, onDone);
  const [problem] = planKitchen(measured).problems;
  const setSize = (key: SizeKey, inches: number) => onChange(withIsland({ ...measured, sizes: { ...measured.sizes, [key]: inches } }, kitchen.island));
  return (
    <div className="drawer-form">
      {(Object.entries(SIZE_LIMITS[kitchen.layout]) as [SizeKey, [number, number]][]).map(([key, [min, max]]) => (
        <SizeField key={key} name={SIZE_NAMES[key]} value={measured.sizes[key]} min={min} max={max} step={1} onChange={(inches) => setSize(key, inches)} />
      ))}
      {kitchen.island > 0 && <p className="quiet">{measured.island < kitchen.island ? `The island gets shorter: ${feet(measured.island)}, to keep the aisles.` : `The island stays ${feet(measured.island)}.`}</p>}
      {(problem || error) && <p className="form-error" role="alert">{problem ?? error}</p>}
      <button className="btn btn-primary" disabled={!!problem || isBusy} onClick={() => act({ action: "measure", sizes: measured.sizes, island: measured.island })}><Check /> Save the sizes</button>
    </div>
  );
}

/** While a typed size cannot be built, the plan stays on the customer's design. */
export function planWhileMeasuring(measured: Kitchen, kitchen: Kitchen) {
  const plan = planKitchen(measured);
  return plan.problems.length ? planKitchen(kitchen) : plan;
}
