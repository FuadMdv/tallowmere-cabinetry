"use client";

import { FileText, Hammer, Percent, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { monthName } from "@/lib/clock";
import { money } from "@/lib/price";
import type { SalesYear } from "@/lib/sales-months";
import { Editor } from "../Editor";
import { SalesChart } from "./SalesChart";
import styles from "./SalesDesk.module.css";

type MeasureName = "quoted" | "ordered" | "won";

const MEASURES: { name: MeasureName; title: string; Icon: LucideIcon; format: (n: number) => string }[] = [
  { name: "quoted", title: "Quoted", Icon: FileText, format: money },
  { name: "ordered", title: "Became orders", Icon: Hammer, format: money },
  { name: "won", title: "Won of answered", Icon: Percent, format: (n) => `${n}%` },
];

/** One figure of the year on the canvas, the other two a press away, and the chosen month on the right. */
export function SalesDesk({ sales }: { sales: SalesYear }) {
  const { months } = sales;
  const [name, setName] = useState<MeasureName>("quoted");
  const [month, setMonth] = useState(months.length - 1);
  const { title, format } = MEASURES.find((measure) => measure.name === name)!;
  const measure = sales[name];
  const isShare = name === "won";
  const year = Number(months[month].slice(0, 4));
  const monthTitle = monthName(`${months[month]}-01`);

  return (
    <Editor
      title={`${sales.won.total}% of the answered quotes became orders, by money`}
      note="The last twelve full months"
      panelLabel="The chosen month"
      panel={[{ year, key: "months" as const }, { year: year - 1, key: "monthsBefore" as const }].map(({ year: shown, key }) => (
        <section key={key}>
          <h2>{monthTitle} {shown}</h2>
          <dl className={styles.month}>
            {MEASURES.map(({ name: id, title: label, Icon, format: write }) => <div key={id} data-shown={id === name || undefined}><dt><Icon /> {label}</dt><dd>{write(sales[id][key][month])}</dd></div>)}
          </dl>
        </section>
      ))}
      footer={
        <>
          <p>{title}, {monthTitle} {year}</p>
          <strong>{format(measure.months[month])}</strong>
          <Change now={measure.months[month]} before={measure.monthsBefore[month]} isShare={isShare} words={`on ${monthTitle} ${year - 1}`} />
        </>
      }
      strip={
        <div className={styles.measures} role="group" aria-label="Choose a figure">
          {MEASURES.map(({ name: id, title: label, Icon, format: write }) => (
            <button key={id} aria-pressed={id === name} onClick={() => setName(id)}>
              <span><Icon /> {label}</span>
              <strong>{write(sales[id].total)}</strong>
              <Change now={sales[id].total} before={sales[id].totalBefore} isShare={id === "won"} words="in a year" />
            </button>
          ))}
        </div>
      }
    >
      <div className={`sheet ${styles.chart}`}>
        <SalesChart title={title} months={months} measure={measure} format={format} isShare={isShare} chosen={month} onChoose={setMonth} />
      </div>
    </Editor>
  );
}

function Change({ now, before, isShare, words }: { now: number; before: number; isShare: boolean; words: string }) {
  if (!before) return <small>Nothing to compare with</small>;
  const change = isShare ? now - before : Math.round((now / before - 1) * 100);
  const amount = `${change < 0 ? "−" : "+"}${Math.abs(change)}${isShare ? (Math.abs(change) === 1 ? " point" : " points") : "%"}`;
  return <small><b className={change < 0 ? "bad" : "good"}>{amount}</b> {words}</small>;
}
