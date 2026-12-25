"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { KitchenPlan } from "@/components/kitchen/KitchenPlan";
import { PageHead } from "@/components/ui";
import { addDays, dayMonth, mondayOf, TODAY } from "@/lib/clock";
import type { Kitchen } from "@/lib/kitchen";
import type { VisitCard } from "@/lib/views";
import { planWhileMeasuring } from "../MeasureForm";
import { VisitSheet } from "./VisitSheet";
import { WeekStrip } from "./WeekStrip";
import styles from "./VisitWeek.module.css";

export function VisitWeek({ visits }: { visits: VisitCard[] }) {
  // The first visit that still waits is the one to prepare for.
  const next = visits.filter((visit) => visit.date >= TODAY && !visit.isMeasured).sort(byTime)[0];
  const [monday, setMonday] = useState(mondayOf(TODAY));
  const [pickedId, setPickedId] = useState(next?.quoteId ?? null);
  /** The sizes typed so far, while somebody is measuring. */
  const [measured, setMeasured] = useState<Kitchen | null>(null);

  const days = Array.from({ length: 5 }, (_, i) => addDays(monday, i));
  const week = visits.filter((visit) => days.includes(visit.date));
  // Late visits of this week are red in the calendar; only the others need a line of their own.
  const late = visits.filter((visit) => visit.date < TODAY && !visit.isMeasured && !week.includes(visit));
  const picked = visits.find((visit) => visit.quoteId === pickedId) ?? null;
  const pick = (visit: VisitCard) => {
    setPickedId(visit.quoteId);
    setMonday(mondayOf(visit.date));
    setMeasured(null);
  };

  return (
    <>
      <PageHead title="Measure visits" note={`${dayMonth(monday)} to ${dayMonth(days[4])}`}>
        {late.length > 0 && <button className={styles.late} onClick={() => pick(late[0])}>{late.length === 1 ? "1 visit has" : `${late.length} visits have`} no sizes yet</button>}
        <button className="btn" aria-label="Week before" onClick={() => setMonday(addDays(monday, -7))}><ChevronLeft /></button>
        <button className="btn" aria-label="Week after" onClick={() => setMonday(addDays(monday, 7))}><ChevronRight /></button>
      </PageHead>

      <WeekStrip days={days} visits={week} pickedId={pickedId} onPick={pick} />

      {picked ? (
        <div className={styles.room}>
          <KitchenPlan plan={planWhileMeasuring(measured ?? picked.kitchen, picked.kitchen)} height={500} />
          <VisitSheet key={picked.quoteId} visit={picked} measured={measured} onMeasure={setMeasured} />
        </div>
      ) : (
        <p className={styles.empty}>Choose a visit to see its room.</p>
      )}
    </>
  );
}

const byTime = (a: VisitCard, b: VisitCard) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
