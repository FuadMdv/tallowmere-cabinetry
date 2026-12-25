"use client";

import { Ruler } from "lucide-react";
import { clockTime, minutesBetween, NOW_TIME, shortDate, TODAY } from "@/lib/clock";
import type { Kitchen } from "@/lib/kitchen";
import { kitchenName, type VisitCard } from "@/lib/views";
import { MeasureForm } from "../MeasureForm";
import styles from "./VisitSheet.module.css";

type SheetProps = { visit: VisitCard; measured: Kitchen | null; onMeasure: (measured: Kitchen | null) => void };

/** What the measurer takes to the house: when, where and what to look out for. The sizes are on the plan. */
export function VisitSheet({ visit, measured, onMeasure }: SheetProps) {
  const { kitchen, isMeasured, canMeasure } = visit;
  return (
    <aside className={styles.sheet}>
      <h2>{visit.name}</h2>
      <p>{timeText(visit)}</p>
      <p>{visit.area}</p>
      <p>{kitchenName(kitchen)}</p>
      {visit.note && <p className={styles.note}>{visit.note}</p>}

      {measured ? (
        <div className={styles.form}>
          <MeasureForm quoteId={visit.quoteId} kitchen={kitchen} measured={measured} onChange={onMeasure} onDone={() => onMeasure(null)} />
          <button className="btn" onClick={() => onMeasure(null)}>Cancel</button>
        </div>
      ) : (
        <>
          {canMeasure && <button className="btn btn-primary" onClick={() => onMeasure(kitchen)}><Ruler /> Enter the sizes</button>}
          {!canMeasure && !isMeasured && <p className="quiet">You can enter the sizes on the day of the visit.</p>}
        </>
      )}
    </aside>
  );
}

function timeText({ date, time }: VisitCard): string {
  if (date !== TODAY) return `${shortDate(date)}, ${clockTime(time)}`;
  const minutes = minutesBetween(NOW_TIME, time);
  if (minutes < 0) return `Today, ${clockTime(time)}`;
  return `Today, ${clockTime(time)}, in ${minutes < 90 ? `${minutes} minutes` : `${Math.round(minutes / 60)} hours`}`;
}
