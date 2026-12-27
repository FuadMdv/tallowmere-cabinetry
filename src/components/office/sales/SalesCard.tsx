"use client";

import { FileText, Hammer, Percent, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { money } from "@/lib/price";
import type { Measure, SalesYear } from "@/lib/sales-months";
import styles from "./SalesCard.module.css";
import { SalesChart } from "./SalesChart";

type MeasureName = "quoted" | "ordered" | "won";
const percent = (n: number) => `${n}%`;

const TABS: { name: MeasureName; title: string; Icon: LucideIcon; format: (n: number) => string }[] = [
  { name: "quoted", title: "Quoted", Icon: FileText, format: money },
  { name: "ordered", title: "Became orders", Icon: Hammer, format: money },
  { name: "won", title: "Share won", Icon: Percent, format: percent },
];

/** Three figures of the year. The chosen one is drawn month by month below. */
export function SalesCard({ sales }: { sales: SalesYear }) {
  const [chosen, setChosen] = useState<MeasureName>("quoted");
  const { title, format } = TABS.find((tab) => tab.name === chosen)!;
  const lastYear = Number(sales.months[0].slice(0, 4)) - 1;
  return (
    <section className={styles.card} aria-label="Sales of the last twelve months">
      <div className={styles.tabs} role="group" aria-label="Choose a figure">
        {TABS.map(({ name, title: label, Icon, format: write }) => (
          <button key={name} aria-pressed={name === chosen} onClick={() => setChosen(name)}>
            <span><Icon /> {label}</span>
            <strong>{write(sales[name].total)}</strong>
            <Change measure={sales[name]} isShare={name === "won"} year={lastYear} />
          </button>
        ))}
      </div>
      <SalesChart title={title} months={sales.months} measure={sales[chosen]} format={format} isShare={chosen === "won"} />
    </section>
  );
}

function Change({ measure: { total, totalBefore }, isShare, year }: { measure: Measure; isShare: boolean; year: number }) {
  if (!totalBefore) return null;
  const change = isShare ? total - totalBefore : Math.round((total / totalBefore - 1) * 100);
  const amount = `${change < 0 ? "−" : "+"}${Math.abs(change)}${isShare ? (Math.abs(change) === 1 ? " point" : " points") : "%"}`;
  return <small><b className={change < 0 ? "bad" : "good"}>{amount}</b> on {year}</small>;
}
