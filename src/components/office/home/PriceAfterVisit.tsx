"use client";

import { RotateCcw } from "lucide-react";
import { useState, type CSSProperties } from "react";
import type { ReadyQuote } from "@/lib/home";
import { money, priceKitchen } from "@/lib/price";
import { priceSteps, withChanges, type ChangeId, type PriceStep } from "@/lib/visit-changes";
import styles from "./PriceAfterVisit.module.css";

/** From the price of the design to the final one. A change can be switched off to see what it does; nothing is saved. */
export function PriceAfterVisit({ ready: { designed, measured, prices } }: { ready: ReadyQuote }) {
  const [off, setOff] = useState<ChangeId[]>([]);
  const [pointedAt, setPointedAt] = useState<ChangeId | null>(null);

  const steps = priceSteps(designed, measured, prices, off);
  const on = steps.filter((step) => step.isOn).map((step) => step.id);
  const price = priceKitchen(withChanges(designed, measured, on), prices);
  const litLines = steps.find((step) => step.id === pointedAt)?.lines ?? [];
  const largest = Math.max(1, ...steps.map((step) => Math.abs(step.to - step.from)));
  const isTrial = off.length > 0;
  const toggle = (id: ChangeId) => setOff(off.includes(id) ? off.filter((other) => other !== id) : [...off, id]);

  return (
    <div className={styles.price}>
      <p className={styles.sum}>Price of the design <b>{money(priceKitchen(designed, prices).total)}</b></p>
      <ul>
        {steps.map((step) => <Change key={step.id} step={step} largest={largest} onPoint={setPointedAt} onToggle={toggle} />)}
      </ul>
      <p className={styles.sum} data-final>{isTrial ? "Trial price" : "Final price"} <b>{money(price.total)}</b></p>
      <div className={styles.trial} role="status">
        {isTrial && <>Only a trial. The saved quote stays. <button className="btn" onClick={() => setOff([])}><RotateCcw /> Put all changes back</button></>}
      </div>

      <h3>All lines</h3>
      <ul>
        {price.lines.map(({ id, label, amount }) => (
          <li key={id} className={styles.line} data-lit={litLines.includes(id) || undefined}>{label} <b>{money(amount)}</b></li>
        ))}
      </ul>
    </div>
  );
}

type ChangeProps = { step: PriceStep; largest: number; onPoint: (id: ChangeId | null) => void; onToggle: (id: ChangeId) => void };

/** One wall that turned out longer or shorter. The bar under it compares the changes with each other. */
function Change({ step: { id, label, designed, measured, isOn, from, to, canSwitch }, largest, onPoint, onToggle }: ChangeProps) {
  const name = label.replace(" cabinets", "");
  const change = to - from;
  const amount = `${change > 0 ? "+" : ""}${money(change)}`;
  return (
    <li className={styles.change} data-off={!isOn || undefined} onMouseEnter={() => onPoint(id)} onMouseLeave={() => onPoint(null)}>
      <button
        role="switch"
        aria-checked={isOn}
        aria-label={`${name}, ${amount}`}
        title={canSwitch ? undefined : "The kitchen cannot be built without this change"}
        disabled={!canSwitch}
        onClick={() => onToggle(id)}
        onFocus={() => onPoint(id)}
        onBlur={() => onPoint(null)}
      />
      <span>{name} <small>{designed} to {measured}</small></span>
      <b>{amount}</b>
      <i data-more={change > 0 || undefined} style={{ "--size": Math.abs(change) / largest } as CSSProperties} />
    </li>
  );
}
