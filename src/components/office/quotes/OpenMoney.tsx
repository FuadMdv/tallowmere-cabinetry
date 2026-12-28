"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { money } from "@/lib/price";
import { STATUSES, type Status } from "@/lib/quotes";
import type { QuoteRow } from "@/lib/views";
import styles from "./OpenMoney.module.css";

type MoneyProps = {
  rows: QuoteRow[];
  stage: Status | null;
  onStage: (stage: Status | null) => void;
  /** The quote under the mouse, here or in the list below. */
  pointedAt: string | null;
  onPoint: (id: string | null) => void;
};

/** From the first design to the answer. */
const STAGES: Status[] = ["new", "deposit", "measured", "sent"];
export const sum = (rows: QuoteRow[]) => rows.reduce((total, row) => total + row.value, 0);

/** All open quotes laid end to end. The length of a piece is its price. */
export function OpenMoney({ rows, stage, onStage, pointedAt, onPoint }: MoneyProps) {
  const stages = STAGES.map((status) => ({ status, rows: rows.filter((row) => row.status === status) })).filter((group) => group.rows.length);
  const widest = Math.max(...stages.map((group) => sum(group.rows)));
  return (
    <section aria-label="Open money by stage">
      <h2>By stage <span>{rows.length} open</span></h2>
      <div className={styles.stages}>
        {stages.map(({ status, rows: list }) => (
          <div key={status} className={styles.stage} data-quiet={(stage && stage !== status) || undefined} style={{ "--share": sum(list) / widest } as CSSProperties}>
            <div className={styles.band}>
              {list.map((row) => (
                <Link
                  key={row.id}
                  href={`/admin/quotes/${row.id}`}
                  aria-label={`${row.name}, ${money(row.value)}`}
                  data-act={row.step.tone !== "quiet" || undefined}
                  data-lit={row.id === pointedAt || undefined}
                  style={{ flexGrow: row.value }}
                  onMouseEnter={() => onPoint(row.id)}
                  onMouseLeave={() => onPoint(null)}
                  title={`${row.name}, ${money(row.value)}`}
                />
              ))}
            </div>
            <button aria-pressed={stage === status} onClick={() => onStage(stage === status ? null : status)}>
              <span>{STATUSES[status]}</span>
              <b>{money(sum(list))}</b>
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
