"use client";

import { useState } from "react";
import { Elevation } from "@/components/kitchen/Elevation";
import { KitchenPlan } from "@/components/kitchen/KitchenPlan";
import { PageHead } from "@/components/ui";
import { clockTime, dayMonth, longDate } from "@/lib/clock";
import { planKitchen, type BoxKind } from "@/lib/layout";
import { money, moneyRange, type LineId } from "@/lib/price";
import { STATUSES } from "@/lib/quotes";
import { kitchenName, type finalQuoteEmail, type QuoteDetail } from "@/lib/views";
import { visitChanges } from "@/lib/visit-changes";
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
    <>
      <PageHead title={quote.contact.name} note={<>{kitchenName(quote.kitchen)}{quote.step.tone !== "accent" && <>. <span className={quote.step.tone}>{quote.step.text || STATUSES[quote.status]}</span></>}</>}>
        <QuoteActions quote={quote} email={email} />
      </PageHead>

      <section className={styles.kitchen}>
        <div className={styles.head}>
          <div>
            <h2>{final ? "Final price" : quote.final ? "Price of the design" : "Price range"}</h2>
            <strong>{final ? money(price.total) : moneyRange(price)}</strong>
          </div>
          {final && <RangeRuler range={quote.estimate} value={price.total} />}
          <div className="segmented">
            <button aria-pressed={!showsPlan} onClick={() => setShowsPlan(false)}>Front</button>
            <button aria-pressed={showsPlan} onClick={() => setShowsPlan(true)}>Plan</button>
          </div>
        </div>
        {showsPlan
          ? <KitchenPlan plan={plan} height={520} isIslandLit={line === "island"} />
          : <Elevation plan={plan} look={kitchen} height={300} lit={(line && LINE_BOXES[line]) ?? []} />}
        {plan.notes.length > 0 && <p className="quiet">{plan.notes.join(" ")}</p>}
        {changes.length > 0 && (
          <dl className={styles.changes}>
            {changes.map(({ id, label, designed, measured }) => <div key={id}><dt>{label.replace(" cabinets", "")}</dt><dd><s>{designed}</s> {measured}</dd></div>)}
            <button onClick={() => setShowsDesign(!showsDesign)}>{showsDesign ? "Back to the measured kitchen" : "See the customer’s design"}</button>
          </dl>
        )}
      </section>

      <div className={styles.parts}>
        <PriceLines price={price} showsTotal={!quote.final} cost={cost} pointedAt={line} onPoint={setLine} />
        <section className={styles.facts}>
          <h2>Customer</h2>
          <p>{quote.contact.email}</p>
          <p>{quote.contact.area}</p>
          {quote.contact.note && <p>{quote.contact.note}</p>}
          <h2>Visit</h2>
          <p>{quote.visit ? `${longDate(quote.visit.date)}, ${clockTime(quote.visit.time)}` : "No visit is booked"}</p>
          <p>{depositText(quote.deposit)}</p>
          <details>
            <summary>History</summary>
            {quote.log.map(({ on, text }, i) => <p key={i}><span>{dayMonth(on)}</span> {text}</p>)}
            <p className="quiet">Quote {quote.id}, price book {quote.bookVersion}</p>
          </details>
        </section>
      </div>
    </>
  );
}

function depositText({ status, paidOn }: QuoteDetail["deposit"]): string {
  if (status === "paid") return `$250 deposit paid on ${dayMonth(paidOn!)}`;
  if (status === "refunded") return "$250 deposit sent back";
  return status === "waiting" ? "The customer opened the payment page" : "No deposit yet";
}
