"use client";

import Link from "next/link";
import { Elevation, frontLength } from "@/components/kitchen/Elevation";
import { dayMonth } from "@/lib/clock";
import { planKitchen } from "@/lib/layout";
import { money } from "@/lib/price";
import { STATUSES } from "@/lib/quotes";
import type { QuoteRow } from "@/lib/views";
import styles from "./QuoteList.module.css";

/** `count` is larger than the number of rows when only the first ones are listed. */
export type QuoteGroup = { title: string; rows: QuoteRow[]; count: number };
type ListProps = { groups: QuoteGroup[]; daysTitle: string; stepTitle: string; pointedAt: string | null; onPoint: (id: string | null) => void };

/** Room for the longest kitchen, in pixels. */
const DRAWING_WIDTH = 210;

/** One line for a quote. The kitchens are drawn to one scale. */
export function QuoteList({ groups, daysTitle, stepTitle, pointedAt, onPoint }: ListProps) {
  const lengths = groups.flatMap((group) => group.rows).map((row) => frontLength(planKitchen(row.kitchen)));
  const scale = Math.min(0.5, DRAWING_WIDTH / Math.max(1, ...lengths));
  return groups.map(({ title, rows, count }, i) => (
    <section key={title} className={styles.group} aria-label={title}>
      <div className={styles.head}>
        <h2>{title} <span>{count}</span></h2>
        {/* The names of the columns are said once, above the first group. */}
        {i === 0 && <><span>Price</span><span>{daysTitle}</span><span>{stepTitle}</span></>}
      </div>
      {rows.map((row) => (
        <Link key={row.id} href={`/admin/quotes/${row.id}`} className={styles.row} data-lit={row.id === pointedAt || undefined} onMouseEnter={() => onPoint(row.id)} onMouseLeave={() => onPoint(null)}>
          <Elevation bare scale={scale} height={42} plan={planKitchen(row.kitchen)} look={row.kitchen} />
          <div className={styles.name}><b>{row.name}</b><span>{row.kitchenName}</span></div>
          <div className={styles.price}>{row.final ? <b>{money(row.final)}</b> : `${money(row.low)} – ${money(row.high)}`}</div>
          <div className={styles.days}>{daysText(row)}</div>
          <Step row={row} />
        </Link>
      ))}
    </section>
  ));
}

function daysText({ days, closedOn }: QuoteRow): string {
  const text = days === 1 ? "1 day" : `${days} days`;
  if (closedOn) return text;
  return days === 0 ? "Today" : `${text} ago`;
}

function Step({ row: { status, closedOn, step } }: { row: QuoteRow }) {
  if (closedOn) return <div className={status === "won" ? "good" : "quiet"}>{STATUSES[status]}, {dayMonth(closedOn)}</div>;
  return <div className={step.tone === "accent" ? undefined : step.tone}>{step.short ?? step.text}</div>;
}
