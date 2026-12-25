"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { addDays, clockTime, dayMonth, mondayOf, shortDate } from "@/lib/clock";
import { VISIT_TIMES, type OpenDay, type Slot } from "@/lib/visits";

type VisitTimesProps = { chosen: Slot | null; onChoose: (slot: Slot) => void };

/** One week of visit times. Taken times stay in place, crossed out, so the grid never jumps. */
export function VisitTimes({ chosen, onChoose }: VisitTimesProps) {
  const [days, setDays] = useState<OpenDay[] | null>(null);
  const [error, setError] = useState(false);
  const [week, setWeek] = useState(0);
  useEffect(() => {
    fetch("/api/visit-times")
      .then((response) => response.json())
      .then((data: { days: OpenDay[] }) => {
        setDays(data.days);
        // Late in a week only Friday may be left; the next week is more useful then.
        const first = mondayOf(data.days[0].date);
        if (data.days.filter((day) => mondayOf(day.date) === first).length < 2) setWeek(1);
      })
      .catch(() => setError(true));
  }, []);

  if (error) return <p className="form-error">We cannot load the visit times. Reload the page.</p>;
  if (!days) return <div className="times-wait"><div className="times-head"><b>Visit times</b></div><div className="times" /></div>;

  const first = mondayOf(days[0].date);
  const last = mondayOf(days[days.length - 1].date);
  const monday = addDays(first, week * 7);
  return (
    <div>
      <div className="times-head">
        <b>{dayMonth(monday)} to {dayMonth(addDays(monday, 4))}</b>
        <div>
          <button type="button" aria-label="Week before" disabled={monday === first} onClick={() => setWeek(week - 1)}><ChevronLeft /></button>
          <button type="button" aria-label="Week after" disabled={monday === last} onClick={() => setWeek(week + 1)}><ChevronRight /></button>
        </div>
      </div>
      <div className="times">
        {Array.from({ length: 5 }, (_, i) => addDays(monday, i)).map((date) => {
          const open = days.find((day) => day.date === date)?.times ?? [];
          return (
            <div key={date}>
              <span>{shortDate(date).replace(/, \w+/, "")}</span>
              {VISIT_TIMES.map((time) => (
                <button key={time} type="button" disabled={!open.includes(time)} aria-label={`${shortDate(date)}, ${clockTime(time)}`} aria-pressed={chosen?.date === date && chosen.time === time} onClick={() => onChoose({ date, time })}>
                  {clockTime(time)}
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
