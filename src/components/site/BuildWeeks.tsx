"use client";

import { useState, type CSSProperties } from "react";
import { Elevation } from "@/components/kitchen/Elevation";
import { useWidth } from "@/components/kitchen/useWidth";
import { DEFAULT_KITCHEN } from "@/lib/kitchen";
import { planKitchen } from "@/lib/layout";

/** Eight weeks of five working days. */
const LAST_DAY = 40;
const WEEKS = Array.from({ length: LAST_DAY / 5 }, (_, i) => i + 1);

const STEPS = [
  { name: "Measure", from: 1, we: "We measure every wall and check that the corners are square. It takes an hour." },
  { name: "Design", from: 2, we: "We redraw your plan with the real sizes and send the final price." },
  { name: "Build", from: 7, we: "We cut, join, paint and dry-fit every cabinet in our shop. It takes 4 to 6 weeks." },
  { name: "Install", from: 38, we: "We hang, level and adjust every door. Then we clean up." },
] as const;

/** The only days a customer has something to do. */
const YOUR_DAYS = [
  { day: 1, text: "Clear the counters. Have your appliance sizes ready." },
  { day: 6, text: "Check the drawings. Say yes, or take your deposit back." },
  { day: 37, text: "Clear the old kitchen. The new one comes tomorrow." },
  { day: 40, text: "Open every drawer before we leave." },
];

const kitchen = { ...DEFAULT_KITCHEN };
const plan = planKitchen(kitchen);
const placeOf = (day: number) => (day - 1) / (LAST_DAY - 1);

/** The kitchen from bare walls to the last door. Moving the day builds it on the drawing. */
export function BuildWeeks() {
  const [day, setDay] = useState(24);
  const [area, width] = useWidth<HTMLDivElement>(1376);
  const isNarrow = width < 640;
  const step = STEPS.findLast(({ from }) => day >= from)!;
  const yours = YOUR_DAYS.find((one) => one.day === day);
  const [build, install] = [STEPS[2].from, STEPS[3].from];
  const built = day < build ? 0 : day >= install ? 1 : (day - build + 1) / (install - build);
  const drawing = <Elevation plan={plan} look={kitchen} height={isNarrow ? 170 : 360} only={isNarrow ? "back" : undefined} />;

  return (
    <>
      <div className="weeks-drawing" ref={area} data-step={step.name.toLowerCase()} style={{ "--built": built } as CSSProperties}>
        <div className="weeks-lines">{drawing}</div>
        <div className="weeks-painted" aria-hidden="true">{drawing}</div>
      </div>

      <div className="weeks-strip sheet">
      <div className="weeks-days">
        <ul aria-hidden="true">
          {YOUR_DAYS.map((one) => <li key={one.day} style={{ "--place": placeOf(one.day) } as CSSProperties} data-now={one.day === day || undefined} />)}
        </ul>
        <input type="range" min={1} max={LAST_DAY} value={day} onChange={(event) => setDay(Number(event.target.value))} aria-label="Working day" aria-valuetext={`Week ${Math.ceil(day / 5)}, ${step.name}`} />
        <ol className="weeks-scale" aria-hidden="true">{WEEKS.map((week) => <li key={week} data-now={week === Math.ceil(day / 5) || undefined}><span>Week </span>{week}</li>)}</ol>
      </div>

      <div className="weeks-step">
        <div className="weeks-names">
          {STEPS.map(({ name, from }) => <button key={name} aria-pressed={name === step.name} onClick={() => setDay(name === "Build" ? 24 : name === "Install" ? LAST_DAY : from)}>{name}</button>)}
        </div>
        <p>{step.we}</p>
        <p data-yours={yours ? true : undefined}>{yours ? <><b>We need you today.</b> {yours.text}</> : "Nothing for you to do today."}</p>
      </div>
      </div>
    </>
  );
}
