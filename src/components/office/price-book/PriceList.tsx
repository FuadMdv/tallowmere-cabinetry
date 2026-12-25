"use client";

import { useState } from "react";
import { money, type PriceKey, type Prices } from "@/lib/price";
import { PRICE_GROUPS } from "@/lib/price-books";
import styles from "./PriceList.module.css";

type ListProps = {
  prices: Prices;
  /** The prices to compare with; the first version has none. */
  before?: Prices;
  /** Without it the list is only for reading. */
  onChange?: (key: PriceKey, value: number) => void;
};

/** The price book, one group at a time. While editing, a changed price keeps the old one beside it. */
export function PriceList({ prices, before, onChange }: ListProps) {
  const [title, setTitle] = useState(PRICE_GROUPS[0].title);
  const { unit, rows } = PRICE_GROUPS.find((group) => group.title === title)!;
  const isMoney = unit === "dollars";
  const show = (value: number) => (isMoney ? money(value) : `× ${value.toFixed(2)}`);
  const limits = isMoney ? { min: 0, max: 20000, step: 1 } : { min: 0.5, max: 3, step: 0.01 };
  const isChanged = (key: PriceKey) => before !== undefined && before[key] !== prices[key];

  return (
    <section>
      <div className={styles.groups}>
        {PRICE_GROUPS.map((group) => <button key={group.title} aria-pressed={group.title === title} onClick={() => setTitle(group.title)}>{group.title}</button>)}
      </div>
      <div className={styles.rows}>
        {rows.map(([key, name, per]) => (
          <label key={key}>
            <span>{name}<small>{per}</small></span>
            {onChange && isChanged(key) && <s>{show(before![key])}</s>}
            {onChange
              ? <input type="number" {...limits} value={prices[key]} onChange={(e) => onChange(key, Number(e.target.value))} />
              : <b title={isChanged(key) ? `Was ${show(before![key])}` : undefined}>{show(prices[key])}</b>}
          </label>
        ))}
      </div>
    </section>
  );
}
