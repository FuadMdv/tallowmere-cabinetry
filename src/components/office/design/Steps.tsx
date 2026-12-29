"use client";

import { useState, type ReactNode } from "react";
import { DOORS, EXTRAS, FINISHES, HARDWARE, LAYOUTS, type Door, type Extra, type Finish, type Hardware, type Kitchen, type Layout } from "@/lib/kitchen";
import { feet, fitToRoom, longestIsland, SIZE_LIMITS, SIZE_NAMES, withIsland, type SizeKey } from "@/lib/layout";
import { money, priceKitchen, type Prices } from "@/lib/price";
import { DoorFront, Handle } from "@/components/kitchen/DoorFront";
import { SizeField } from "./SizeField";
import type { Change } from "./useKitchen";

type StepProps = { kitchen: Kitchen; price: number; prices: Prices; change: Change };

const STEPS = { Layout: LayoutStep, Sizes: SizesStep, Doors: DoorsStep, Finish: FinishStep, Hardware: HardwareStep, Extras: ExtrasStep };
type StepName = keyof typeof STEPS;

/** One panel for all choices. Its height is fixed in the CSS, so nothing below it moves between steps. */
export function Steps(props: StepProps) {
  const [open, setOpen] = useState<StepName>("Finish");
  const Step = STEPS[open];
  return (
    <div className="steps">
      <div className="step-tabs" role="tablist">
        {(Object.keys(STEPS) as StepName[]).map((name) => (
          <button key={name} role="tab" aria-selected={name === open} onClick={() => setOpen(name)}>{name}</button>
        ))}
      </div>
      <div className="step-body" role="tabpanel" aria-label={open}><Step {...props} /></div>
    </div>
  );
}

type OptionProps = { name: string; note?: string; isChosen: boolean; effect: number; onChoose: () => void; children: ReactNode };

/** One choice with a sample and what it would do to the price right now. */
function Option({ name, note, isChosen, effect, onChoose, children }: OptionProps) {
  return (
    <button className="option" aria-pressed={isChosen} onClick={onChoose}>
      {children}
      <span>
        <b>{name}</b>
        {note && <small>{note}</small>}
      </span>
      <em>{isChosen ? "Chosen" : effect !== 0 && `${effect > 0 ? "+" : ""}${money(effect)}`}</em>
    </button>
  );
}

const keys = <T extends object>(list: T) => Object.keys(list) as (keyof T)[];

function LayoutStep({ kitchen, price, prices, change }: StepProps) {
  const longest = longestIsland(kitchen.layout, kitchen.sizes);
  const setIsland = (length: number) => change({ ...kitchen, island: length }, length ? `Island ${feet(length)}` : "No island");
  return (
    <>
      <div className="options">
        {keys(LAYOUTS).map((layout) => {
          // The changed cabinets belong to the old walls, so a new layout starts clean.
          const next = fitToRoom({ ...kitchen, layout, swaps: layout === kitchen.layout ? kitchen.swaps : [] });
          return (
            <Option key={layout} {...LAYOUTS[layout]} isChosen={layout === kitchen.layout} effect={priceKitchen(next, prices).total - price} onChoose={() => change(next, LAYOUTS[layout].name)}>
              <LayoutSample layout={layout} />
            </Option>
          );
        })}
      </div>
      <label className="island-row">
        <input type="checkbox" checked={kitchen.island > 0} disabled={!longest} onChange={(e) => setIsland(e.target.checked ? Math.min(72, longest) : 0)} />
        <span>Island</span>
        <input type="range" aria-label="Island length" min={48} max={Math.max(48, longest)} step={3} value={kitchen.island || 48} disabled={!kitchen.island} onChange={(e) => setIsland(Number(e.target.value))} />
        <b>{kitchen.island ? feet(kitchen.island) : longest ? "None" : "No room"}</b>
      </label>
    </>
  );
}

function LayoutSample({ layout }: { layout: Layout }) {
  const runs: Record<Layout, string> = {
    straight: "M4 8H52",
    l: "M8 40V8H52",
    u: "M8 40V8H48V40",
    galley: "M4 8H52M4 36H52",
  };
  return (
    <svg className="sample" viewBox="0 0 56 44" aria-hidden="true">
      <path d={runs[layout]} fill="none" stroke="var(--ink-2)" strokeWidth={7} />
    </svg>
  );
}

function SizesStep({ kitchen, change }: StepProps) {
  const setSize = (key: SizeKey, inches: number) => {
    const next = { ...kitchen, sizes: { ...kitchen.sizes, [key]: inches } };
    change(withIsland(next, kitchen.island), `${SIZE_NAMES[key]} ${feet(inches)}`);
  };
  return (
    <div className="size-list">
      {(Object.entries(SIZE_LIMITS[kitchen.layout]) as [SizeKey, [number, number]][]).map(([key, [min, max]]) => (
        <SizeField key={`${kitchen.layout}-${key}`} name={SIZE_NAMES[key]} value={kitchen.sizes[key]} min={min} max={max} onChange={(inches) => setSize(key, inches)} />
      ))}
      <p>Measure along the wall. We measure again before we build.</p>
    </div>
  );
}

function DoorsStep({ kitchen, price, prices, change }: StepProps) {
  return (
    <div className="options">
      {keys(DOORS).map((door: Door) => {
        const next = { ...kitchen, door };
        return (
          <Option key={door} {...DOORS[door]} isChosen={door === kitchen.door} effect={priceKitchen(next, prices).total - price} onChoose={() => change(next, `${DOORS[door].name} doors`)}>
            <svg className="sample door-sample" viewBox="0 0 24 30" aria-hidden="true">
              <DoorFront x={1.5} y={1} width={21} height={28} door={door} finish={kitchen.finish} />
            </svg>
          </Option>
        );
      })}
    </div>
  );
}

function FinishStep({ kitchen, price, prices, change }: StepProps) {
  return (
    <div className="swatches">
      {keys(FINISHES).map((finish: Finish) => {
        const next = { ...kitchen, finish };
        const effect = priceKitchen(next, prices).total - price;
        return (
          <button key={finish} aria-pressed={finish === kitchen.finish} onClick={() => change(next, FINISHES[finish].name)}>
            <svg className="door-sample" viewBox="0 0 40 24" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <DoorFront x={-1} y={-1} width={42} height={26} door="slab" finish={finish} />
            </svg>
            <b>{FINISHES[finish].name}</b>
            {effect !== 0 && <small>{effect > 0 && "+"}{money(effect)}</small>}
          </button>
        );
      })}
    </div>
  );
}

function HardwareStep({ kitchen, price, prices, change }: StepProps) {
  return (
    <div className="options">
      {keys(HARDWARE).map((hardware: Hardware) => {
        const next = { ...kitchen, hardware };
        return (
          <Option key={hardware} {...HARDWARE[hardware]} isChosen={hardware === kitchen.hardware} effect={priceKitchen(next, prices).total - price} onChoose={() => change(next, HARDWARE[hardware].name)}>
            <svg className="sample door-sample" viewBox="0 0 12 10" aria-hidden="true">
              <DoorFront x={0.4} y={0.4} width={11.2} height={9.2} door="slab" finish={kitchen.finish} />
              <Handle hardware={hardware} x={6} y={5} />
            </svg>
          </Option>
        );
      })}
    </div>
  );
}

function ExtrasStep({ kitchen, price, prices, change }: StepProps) {
  return (
    <div className="extras">
      {keys(EXTRAS).map((extra: Extra) => {
        const isOn = kitchen.extras.includes(extra);
        const next = { ...kitchen, extras: isOn ? kitchen.extras.filter((e) => e !== extra) : [...kitchen.extras, extra] };
        const effect = priceKitchen(next, prices).total - price;
        return (
          <label key={extra}>
            <input type="checkbox" checked={isOn} onChange={() => change(next, isOn ? `No ${EXTRAS[extra].name.toLowerCase()}` : EXTRAS[extra].name)} />
            <span>
              <b>{EXTRAS[extra].name}</b>
              <small>{EXTRAS[extra].note}</small>
            </span>
            <em>{effect === 0 ? "No room" : isOn ? money(-effect) : `${effect > 0 ? "+" : ""}${money(effect)}`}</em>
          </label>
        );
      })}
    </div>
  );
}
