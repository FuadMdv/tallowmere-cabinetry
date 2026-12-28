"use client";

import Link from "next/link";
import { Elevation } from "@/components/kitchen/Elevation";
import { dayMonth } from "@/lib/clock";
import { planKitchen } from "@/lib/layout";
import { money } from "@/lib/price";
import { STATUSES } from "@/lib/quotes";
import type { QuoteRow } from "@/lib/views";
import styles from "./QuoteList.module.css";

/** `count` is larger than the number of rows when only the first ones are listed. */
export type QuoteGroup = { title: string; rows: QuoteRow[]; count: number };
type ListProps = { groups: QuoteGroup[]; pointedAt: string | null; onPoint: (id: string | null) => void };

/** A card for each quote: the kitchen in its own finish, then the price and what happens next. */
export function QuoteList({ groups, pointedAt, onPoint }: ListProps) {
  return groups.map(({ title, rows, count }) => (
    <section key={title} className={styles.group} aria-label={title}>
      <h2>{title} <span>{count}</span></h2>
      <div className={styles.cards}>
        {rows.map((row) => (
          <Link key={row.id} href={`/admin/quotes/${row.id}`} className={`sheet ${styles.quote}`} data-lit={row.id === pointedAt || undefined} onMouseEnter={() => onPoint(row.id)} onMouseLeave={() => onPoint(null)}>
            <span className={styles.front}><Elevation bare height={104} plan={planKitchen(row.kitchen)} look={row.kitchen} /></span>
            <span className={styles.name}><b>{row.name}</b><b>{row.final ? money(row.final) : `${money(row.low)} – ${money(row.high)}`}</b></span>
            <span className={styles.kitchen}>{row.kitchenName}</span>
            <span className={styles.step}><Step row={row} /><span>{daysText(row)}</span></span>
          </Link>
        ))}
      </div>
    </section>
  ));
}

function daysText({ days, closedOn }: QuoteRow): string {
  const text = days === 1 ? "1 day" : `${days} days`;
  if (closedOn) return `Took ${text}`;
  return days === 0 ? "Today" : `${text} ago`;
}

function Step({ row: { status, closedOn, step } }: { row: QuoteRow }) {
  if (closedOn) return <span className={status === "won" ? "good" : "quiet"}>{STATUSES[status]}, {dayMonth(closedOn)}</span>;
  return <span className={step.tone === "accent" ? undefined : step.tone}>{step.short ?? step.text}</span>;
}
