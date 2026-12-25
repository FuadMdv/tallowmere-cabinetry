import type { CSSProperties } from "react";
import { money, type Range } from "@/lib/price";
import styles from "./RangeRuler.module.css";

/** The promised range as one line with the final price on it. The line runs a little past both ends, and further when the price does. */
export function RangeRuler({ range: { low, high }, value }: { range: Range; value: number }) {
  const spare = (high - low) * 0.12;
  const from = Math.min(low, value) - spare;
  const to = Math.max(high, value) + spare;
  const at = (amount: number) => (amount - from) / (to - from);
  const isInside = value >= low && value <= high;
  return (
    <div className={styles.ruler} style={{ "--value": at(value), "--low": at(low), "--high": at(high) } as CSSProperties} role="img" aria-label={`The customer saw ${money(low)} to ${money(high)}; the final price is ${isInside ? "inside" : "outside"} it`}>
      <p>{isInside ? "Inside" : "Outside"} the range the customer saw</p>
      <div className={styles.line}><i /><b /></div>
      <div className={styles.ends}><span>{money(low)}</span><span>{money(high)}</span></div>
    </div>
  );
}
