import { money, type Estimate, type LineId } from "@/lib/price";
import styles from "./PriceLines.module.css";

type LinesProps = {
  price: Estimate;
  /** Before the visit the page shows a range, so the lines need a sum of their own. */
  showsTotal: boolean;
  /** What the shop spends. Null for everybody but the owner. */
  cost: number | null;
  pointedAt: LineId | null;
  onPoint: (line: LineId | null) => void;
};

/** The lines of the price above. Pointing at one lights up its cabinets. */
export function PriceLines({ price, showsTotal, cost, pointedAt, onPoint }: LinesProps) {
  const left = cost === null ? 0 : price.total - cost;
  return (
    <section aria-label="What the price is made of">
      <h2>Made of</h2>
      <ul className={styles.lines} onMouseLeave={() => onPoint(null)}>
        {price.lines.map(({ id, label, detail, amount }) => (
          <li key={id} data-lit={pointedAt === id || undefined} onMouseEnter={() => onPoint(id)}>
            <span>{label} <small>{detail}</small></span>
            <b>{money(amount)}</b>
          </li>
        ))}
      </ul>
      {(showsTotal || cost !== null) && (
        <dl className={styles.sums}>
          {showsTotal && <div><dt>Before measuring</dt><dd>{money(price.total)}</dd></div>}
          {cost !== null && (
            <>
              <div><dt>Shop cost</dt><dd>{money(cost)}</dd></div>
              <div><dt>Left for the shop, {Math.round((left / price.total) * 100)}%</dt><dd className="good">{money(left)}</dd></div>
            </>
          )}
        </dl>
      )}
    </section>
  );
}
