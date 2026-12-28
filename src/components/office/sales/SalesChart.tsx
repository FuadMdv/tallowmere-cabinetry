"use client";

import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { monthName } from "@/lib/clock";
import type { Measure } from "@/lib/sales-months";
import styles from "./SalesChart.module.css";

/** The chart has its own units and is stretched to the size of the page. */
const WIDTH = 1100;
const HEIGHT = 300;

type ChartProps = { title: string; months: string[]; measure: Measure; format: (n: number) => string; isShare: boolean; chosen: number; onChoose: (index: number) => void };

/** One line for this year, and a thin gray one for the year before. */
export function SalesChart({ title, months, measure, format, isShare, chosen, onChoose }: ChartProps) {
  const last = months.length - 1;
  const [hovered, setHovered] = useState<number | null>(null);
  const shown = hovered ?? chosen;

  const ticks = scaleFor(Math.max(...measure.months, ...measure.monthsBefore), isShare);
  const top = ticks.at(-1)!;
  const line = (values: number[]) => values.map((value, i) => `${(i / last) * WIDTH},${HEIGHT - (value / top) * HEIGHT}`).join(" ");
  const year = Number(months[last].slice(0, 4));

  /** One tab stop for the chart; the arrow keys walk from month to month. */
  const walk = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = Math.min(last, Math.max(0, chosen + step));
    onChoose(next);
    (event.currentTarget.children[next] as HTMLButtonElement).focus();
  };

  return (
    <div className={styles.chart}>
      <p className={styles.legend}><span>{year}</span><span>{year - 1}</span></p>
      <div className={styles.plot}>
        {ticks.map((tick) => <span key={tick} className={styles.tick} style={{ bottom: `${(tick / top) * 100}%` }}><i>{short(tick, isShare)}</i></span>)}
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden>
          <polyline className={styles.before} points={line(measure.monthsBefore)} />
          <polyline className={styles.now} points={line(measure.months)} />
        </svg>

        <div className={styles.point} data-side={shown > last - 2 ? "left" : shown < 2 ? "right" : undefined} style={{ "--x": shown / last, "--y": measure.months[shown] / top } as CSSProperties}>
          <p>{monthName(`${months[shown]}-01`)} <b>{format(measure.months[shown])}</b><span>{year - 1} {format(measure.monthsBefore[shown])}</span></p>
        </div>

        <div className={styles.months} role="group" aria-label={`${title}, choose a month`} onKeyDown={walk} onMouseLeave={() => setHovered(null)}>
          {months.map((month, i) => (
            <button
              key={month}
              tabIndex={i === chosen ? 0 : -1}
              aria-pressed={i === chosen}
              aria-label={`${monthName(`${month}-01`)}: ${format(measure.months[i])}, a year before ${format(measure.monthsBefore[i])}`}
              data-shown={i === shown || undefined}
              style={{ left: `${(i / last) * 100}%` }}
              onClick={() => onChoose(i)}
              onMouseEnter={() => setHovered(i)}
            >
              {monthName(`${month}-01`)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const short = (n: number, isShare: boolean) => (isShare ? `${n}%` : n ? `$${n / 1000}k` : "$0");

/** A few round steps from zero to just above the largest value. */
function scaleFor(largest: number, isShare: boolean): number[] {
  const steps = isShare ? [10, 20, 25] : [10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];
  const step = steps.find((size) => largest / size <= 5) ?? steps.at(-1)!;
  return Array.from({ length: Math.max(1, Math.ceil(largest / step)) + 1 }, (_, i) => i * step);
}
