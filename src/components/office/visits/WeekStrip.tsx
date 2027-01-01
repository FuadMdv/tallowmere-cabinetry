"use client";

import { Fragment, useEffect, useRef } from "react";
import { clockTime, shortDate, today } from "@/lib/clock";
import { VISIT_TIMES } from "@/lib/visits";
import type { VisitCard } from "@/lib/views";
import styles from "./WeekStrip.module.css";

type StripProps = { days: string[]; visits: VisitCard[]; pickedId: string | null; onPick: (visit: VisitCard) => void };

/** Five days with three visit times each; an empty place is a free time. */
export function WeekStrip({ days, visits, pickedId, onPick }: StripProps) {
  const strip = useRef<HTMLDivElement>(null);
  // A phone shows two days at a time, so it starts at today.
  useEffect(() => {
    const today = strip.current?.querySelector<HTMLElement>("[data-today]");
    if (today) strip.current!.scrollLeft = today.offsetLeft - 82;
  }, [days]);

  return (
    <div className={styles.scroller} ref={strip}>
      <div className={styles.strip}>
        <span />
        {days.map((date) => <h2 key={date} data-today={date === today() || undefined}>{date === today() ? "Today" : shortDate(date)}</h2>)}
        {VISIT_TIMES.map((time) => (
          <Fragment key={time}>
            <span className={styles.time}>{clockTime(time)}</span>
            {days.map((date) => {
              const visit = visits.find((v) => v.date === date && v.time === time);
              return (
                <div key={date} data-today={date === today() || undefined}>
                  {visit && (
                    <button aria-pressed={visit.quoteId === pickedId} onClick={() => onPick(visit)}>
                      <b>{visit.name}</b>
                      {visit.isMeasured && <span>Measured</span>}
                      {isLate(visit) && <span className="bad">No sizes yet</span>}
                    </button>
                  )}
                </div>
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

const isLate = (visit: VisitCard) => !visit.isMeasured && visit.date < today();
