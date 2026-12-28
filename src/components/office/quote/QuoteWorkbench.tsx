"use client";

import { useState } from "react";
import { Elevation } from "@/components/kitchen/Elevation";
import { KitchenPlan } from "@/components/kitchen/KitchenPlan";
import { clockTime, dayMonth, longDate } from "@/lib/clock";
import { planKitchen, type BoxKind } from "@/lib/layout";
import { money, moneyRange, type LineId } from "@/lib/price";
import { STATUSES } from "@/lib/quotes";
import { kitchenName, type finalQuoteEmail, type QuoteDetail } from "@/lib/views";
import { visitChanges } from "@/lib/visit-changes";
import { Editor } from "../Editor";
import { PriceLines } from "./PriceLines";
import { QuoteActions } from "./QuoteActions";
import { RangeRuler } from "./RangeRuler";
import styles from "./QuoteWorkbench.module.css";

/** Which cabinets a price line is about. Lines that touch every cabinet light up nothing. */
const LINE_BOXES: Partial<Record<LineId, BoxKind[]>> = {
  base: ["base"],
  wall: ["wall"],
  corner: ["corner-base", "corner-wall"],
  tall: ["tall"],
  island: ["island"],
};

type WorkbenchProps = { quote: QuoteDetail; email: ReturnType<typeof finalQuoteEmail> | null };

export function QuoteWorkbench({ quote, email }: WorkbenchProps) {
  const [showsPlan, setShowsPlan] = useState(false);
  const [showsDesign, setShowsDesign] = useState(false);
  const [line, setLine] = useState<LineId | null>(null);
  // The measured kitchen, unless there is none yet or the customer's own design is asked for.
  const final = showsDesign ? null : quote.final;
  const { kitchen, price } = final ?? { kitchen: quote.kitchen, price: quote.estimate };
  const plan = planKitchen(kitchen);
  const changes = quote.final ? visitChanges(quote.kitchen, quote.final.kitchen) : [];
  // The cost belongs to the price that counts, so it is not shown under the old design.
  const cost = showsDesign && quote.final ? null : quote.cost;

  return (
    <Editor
      title={quote.contact.name}
      note={<>{kitchenName(quote.kitchen)}{quote.step.tone !== "accent" && <>. <span className={quote.step.tone}>{quote.step.text || STATUSES[quote.status]}</span></>}</>}
      actions={<QuoteActions quote={quote} email={email} />}
      panelLabel="Price and customer"
      panel={
        <>
          <PriceLines price={price} showsTotal={!quote.final} cost={cost} pointedAt={line} onPoint={setLine} />
          <section className={styles.facts}>
            <h2>Customer</h2>
            <p>{quote.contact.email}</p>
            <p>{quote.contact.area}</p>
            {quote.contact.note && <p>{quote.contact.note}</p>}
          </section>
          <section className={styles.facts}>
            <h2>Visit</h2>
            <p>{quote.visit ? `${longDate(quote.visit.date)}, ${clockTime(quote.visit.time)}` : "No visit is booked"}</p>
            <p>{depositText(quote.deposit)}</p>
          </section>
          <section className={styles.facts}>
            <details>
              <summary>History</summary>
              {quote.log.map(({ on, text }, i) => <p key={i}><span>{dayMonth(on)}</span> {text}</p>)}
              <p className="quiet">Quote {quote.id}, price book {quote.bookVersion}</p>
            </details>
          </section>
        </>
      }
      footer={
        <>
          <p>{final ? "Final price" : quote.final ? "Price of the design" : "Price range"}</p>
          <strong data-range={!final || undefined}>{final ? money(price.total) : moneyRange(price)}</strong>
        </>
      }
      strip={quote.final && (
        <div className={styles.visit}>
          <RangeRuler range={quote.estimate} value={quote.final.price.total} />
          {changes.length > 0 && (
            <dl>{changes.map(({ id, label, designed, measured }) => <div key={id}><dt>{label.replace(" cabinets", "")}</dt><dd><s>{designed}</s> {measured}</dd></div>)}</dl>
          )}
        </div>
      )}
    >
      <div className={styles.views}>
        <div className="segmented">
          <button aria-pressed={!showsPlan} onClick={() => setShowsPlan(false)}>Front</button>
          <button aria-pressed={showsPlan} onClick={() => setShowsPlan(true)}>Plan</button>
        </div>
        {changes.length > 0 && (
          <div className="segmented">
            <button aria-pressed={!showsDesign} onClick={() => setShowsDesign(false)}>As measured</button>
            <button aria-pressed={showsDesign} onClick={() => setShowsDesign(true)}>As designed</button>
          </div>
        )}
      </div>
      <div className={styles.kitchen}>
        {showsPlan
          ? <KitchenPlan plan={plan} height={560} isIslandLit={line === "island"} />
          : <Elevation plan={plan} look={kitchen} height={400} lit={(line && LINE_BOXES[line]) ?? []} />}
      </div>
      {plan.notes.length > 0 && <p className={styles.notes}>{plan.notes.join(" ")}</p>}
    </Editor>
  );
}

function depositText({ status, paidOn }: QuoteDetail["deposit"]): string {
  if (status === "paid") return `$250 deposit paid on ${dayMonth(paidOn!)}`;
  if (status === "refunded") return "$250 deposit sent back";
  return status === "waiting" ? "The customer opened the payment page" : "No deposit yet";
}
