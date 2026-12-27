"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Elevation } from "@/components/kitchen/Elevation";
import type { HomeView, WaitingQuote } from "@/lib/home";
import type { Kitchen } from "@/lib/kitchen";
import { planKitchen } from "@/lib/layout";
import { money, priceKitchen } from "@/lib/price";
import { Inspector } from "./Inspector";
import { NextStep } from "./NextStep";
import styles from "./OfficeHome.module.css";

const headline = (quote: WaitingQuote) => {
  const first = quote.name.split(" ")[0];
  if (quote.task === "send") return `${first}’s kitchen is measured and priced`;
  if (quote.task === "measure") return `${first}’s kitchen needs its sizes`;
  if (quote.task === "refund") return `${first} paid twice`;
  if (quote.task === "visit") return `${first}’s kitchen needs a visit`;
  return `${first} has not answered yet`;
};

/** An editor with one kitchen open: the drawing on its canvas, the choices on the right, the other waiting kitchens below. */
export function OfficeHome({ view: { ready, queue } }: { view: HomeView }) {
  const [chosenId, setChosenId] = useState(queue[0]?.id);
  /** Who got the last quote. A sent quote leaves the list and the next kitchen opens. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  /** Choices tried on the screen, while the customer is on the phone. Nothing of it is saved. */
  const [trial, setTrial] = useState<Partial<Kitchen>>({});
  const quote = queue.find(({ id }) => id === chosenId) ?? queue[0];
  if (!quote) return <div className={styles.empty}><h1>Nobody is waiting</h1><p>Every open quote is with its customer.</p></div>;

  const kitchen = { ...quote.kitchen, ...trial };
  const change = priceKitchen(kitchen, quote.prices).total - priceKitchen(quote.kitchen, quote.prices).total;

  function open(id: string) {
    setChosenId(id);
    setTrial({});
    setSentTo(null);
  }

  return (
    <div className={styles.editor}>
      <header className={styles.bar}>
        <h1>{headline(quote)}</h1>
        {sentTo && <p className={styles.sent} role="status"><Check /> Sent to {sentTo}</p>}
        <NextStep key={quote.id} quote={quote} ready={ready?.id === quote.id ? ready : null} onSent={() => setSentTo(quote.name)} />
      </header>
      <div className={styles.canvas}>
        <div className={styles.drawing} key={quote.id}><Elevation plan={planKitchen(kitchen)} look={kitchen} height={400} /></div>
        <ul className={styles.sheets} aria-label="Quotes that need you">
          {queue.map((other) => (
            <li key={other.id}>
              <button aria-pressed={other.id === quote.id} onClick={() => open(other.id)}>
                <span><Elevation bare height={44} plan={planKitchen(other.kitchen)} look={other.kitchen} /></span>
                <b>{other.name}</b>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Inspector
        kitchen={kitchen}
        price={money(quote.value + change)}
        change={change}
        isTrial={Object.keys(trial).length > 0}
        onChange={(choice) => setTrial({ ...trial, ...choice })}
        onReset={() => setTrial({})}
      />
    </div>
  );
}
