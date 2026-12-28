"use client";

import { MapPin, PencilRuler, Ruler, StickyNote } from "lucide-react";
import type { Kitchen } from "@/lib/kitchen";
import { feet, SIZE_LIMITS, SIZE_NAMES, type SizeKey } from "@/lib/layout";
import { kitchenName, type VisitCard } from "@/lib/views";
import { MeasureForm } from "../MeasureForm";
import styles from "./VisitSheet.module.css";

type SheetProps = { visit: VisitCard; measured: Kitchen | null; onMeasure: (measured: Kitchen | null) => void };

/** What the measurer takes to the house: when, where and what to look out for. */
export function VisitSheet({ visit, measured, onMeasure }: SheetProps) {
  const { kitchen, isMeasured, canMeasure } = visit;
  return (
    <>
      <section className={styles.visit}>
        <h2>{visit.name}</h2>
        <p><MapPin /> {visit.area}</p>
        <p><PencilRuler /> {kitchenName(kitchen)}</p>
        {visit.note && <p><StickyNote /> {visit.note}</p>}
      </section>
      <section className={styles.form}>
        {measured ? (
          <>
            <MeasureForm quoteId={visit.quoteId} kitchen={kitchen} measured={measured} onChange={onMeasure} onDone={() => onMeasure(null)} />
            <button className="btn" onClick={() => onMeasure(null)}>Cancel</button>
          </>
        ) : (
          <>
            <h2>Sizes <span>{isMeasured ? "Measured" : "From the customer"}</span></h2>
            <dl>
              {(Object.keys(SIZE_LIMITS[kitchen.layout]) as SizeKey[]).map((key) => <div key={key}><dt>{SIZE_NAMES[key]}</dt><dd>{feet(kitchen.sizes[key])}</dd></div>)}
            </dl>
            {canMeasure && <button className="btn btn-primary" onClick={() => onMeasure(kitchen)}><Ruler /> Enter the sizes</button>}
            {!canMeasure && !isMeasured && <p className="quiet">You can enter the sizes on the day of the visit.</p>}
          </>
        )}
      </section>
    </>
  );
}
