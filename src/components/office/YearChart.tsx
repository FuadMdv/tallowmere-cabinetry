"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { addDays, dayMonth, monthName } from "@/lib/clock";
import { money } from "@/lib/price";
import type { QuoteWeek } from "@/lib/quote-weeks";
import styles from "./YearChart.module.css";

const TICK = 50_000;

export const weekName = (monday: string) => `${dayMonth(monday)} to ${dayMonth(addDays(monday, 6))}`;

type ChartProps = { weeks: QuoteWeek[]; chosen: string | null; onChoose: (monday: string | null) => void };

export function YearChart({ weeks, chosen, onChoose }: ChartProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // On a phone the year is wider than the screen, so it starts from the newest weeks.
  useEffect(() => {
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth });
  }, []);

  /** The scale ends at the first round step above the best week. */
  const top = TICK * Math.max(1, Math.ceil(Math.max(...weeks.map((week) => week.quoted)) / TICK));
  const chosenIndex = weeks.findIndex((week) => week.monday === chosen);
  // The totals follow the list below: the chosen week, or the whole year.
  const counted = chosenIndex < 0 ? weeks : [weeks[chosenIndex]];
  const sum = (key: "quoted" | "ordered") => counted.reduce((total, week) => total + week[key], 0);
  const ticks = Array.from({ length: top / TICK + 1 }, (_, i) => i * TICK);

  return (
    <section className={styles.chartSection} aria-label="Quotes by week">
      <div className={styles.totals}>
        <p><strong>{money(sum("quoted"))}</strong> quoted {chosen ? weekName(chosen) : "in a year"}</p>
        <p><i data-kind="ordered" /><b>{money(sum("ordered"))}</b> became orders</p>
      </div>
      <div className={styles.chart}>
        <div className={styles.money} aria-hidden>
          {ticks.map((tick) => <span key={tick} style={{ bottom: `${(tick / top) * 100}%` }}>{tick ? `$${tick / 1000}k` : "$0"}</span>)}
        </div>
        <div className={styles.scroller} ref={scroller}>
          <div className={styles.year}>
            <div className={styles.plot} onMouseLeave={() => setHovered(null)}>
              {ticks.map((tick) => <hr key={tick} style={{ bottom: `${(tick / top) * 100}%` }} />)}
              <Columns weeks={weeks} top={top} />
              <WeekButtons weeks={weeks} chosen={chosenIndex} onChoose={onChoose} onHover={setHovered} />
              {hovered !== null && <WeekNote week={weeks[hovered]} place={(hovered + 0.5) / weeks.length} height={weeks[hovered].quoted / top} />}
            </div>
            <Months weeks={weeks} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** A column for everything quoted in a week, with the part that became orders at its foot. */
function Columns({ weeks, top }: { weeks: QuoteWeek[]; top: number }) {
  return (
    <div className={styles.columns} aria-hidden>
      {weeks.map(({ monday, quoted, ordered }) => (
        <i key={monday} style={{ height: `${(quoted / top) * 100}%` }}>
          {ordered > 0 && <b style={{ height: `${(ordered / quoted) * 100}%` }} />}
        </i>
      ))}
    </div>
  );
}

type ButtonsProps = { weeks: QuoteWeek[]; chosen: number; onChoose: (monday: string | null) => void; onHover: (index: number | null) => void };

/** One tab stop for the whole year; the arrow keys walk from week to week. */
function WeekButtons({ weeks, chosen, onChoose, onHover }: ButtonsProps) {
  const [focused, setFocused] = useState(weeks.length - 1);
  const walk = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    const target = event.currentTarget.children[Math.min(weeks.length - 1, Math.max(0, focused + step))];
    (target as HTMLButtonElement).focus();
  };
  return (
    <div className={styles.buttons} role="group" aria-label="Choose a week" onKeyDown={walk}>
      {weeks.map((week, i) => (
        <button
          key={week.monday}
          tabIndex={i === focused ? 0 : -1}
          aria-pressed={i === chosen}
          aria-label={`${weekName(week.monday)}: ${money(week.quoted)} quoted, ${money(week.ordered)} became orders`}
          onClick={() => onChoose(i === chosen ? null : week.monday)}
          onMouseEnter={() => onHover(i)}
          onFocus={() => { setFocused(i); onHover(i); }}
          onBlur={() => onHover(null)}
        />
      ))}
    </div>
  );
}

/** The exact numbers of the week under the mouse, above its column. */
function WeekNote({ week, place, height }: { week: QuoteWeek; place: number; height: number }) {
  const side = place < 0.12 ? "right" : place > 0.88 ? "left" : undefined;
  return (
    <dl className={styles.note} data-side={side} style={{ left: `${place * 100}%`, bottom: `${height * 100}%` }}>
      <div><dt>{weekName(week.monday)}</dt></div>
      <div><dt>Quoted, {week.count}</dt><dd>{money(week.quoted)}</dd></div>
      <div><dt>Became orders</dt><dd>{money(week.ordered)}</dd></div>
      {week.stillOpen > 0 && <div><dt>Still open</dt><dd>{week.stillOpen}</dd></div>}
    </dl>
  );
}

function Months({ weeks }: { weeks: QuoteWeek[] }) {
  const starts = weeks.flatMap(({ monday }, i) => (i > 0 && monday.slice(0, 7) !== weeks[i - 1].monday.slice(0, 7) ? [{ monday, i }] : []));
  return (
    <div className={styles.months} aria-hidden>
      {starts.map(({ monday, i }) => (
        <span key={monday} style={{ left: `${((i + 0.5) / weeks.length) * 100}%` }}>{monthName(monday)}</span>
      ))}
    </div>
  );
}
