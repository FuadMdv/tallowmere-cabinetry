"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { PageHead } from "@/components/ui";
import { OPEN_STATUSES, type Status } from "@/lib/quotes";
import type { QuoteWeek } from "@/lib/quote-weeks";
import type { QuoteRow } from "@/lib/views";
import { weekName, YearChart } from "../YearChart";
import { OpenMoney } from "./OpenMoney";
import { QuoteList, type QuoteGroup } from "./QuoteList";
import styles from "./QuotesDesk.module.css";

type DeskProps = { rows: QuoteRow[]; year: QuoteWeek[] };

const WAITING = "Waiting for the customer or the visit";

/** Closed quotes shown before "Show all". */
const LATEST = 12;

const isOpen = (row: QuoteRow) => OPEN_STATUSES.includes(row.status);
const group = (title: string, rows: QuoteRow[]): QuoteGroup => ({ title, rows, count: rows.length });
const needsUs = (row: QuoteRow) => row.step.tone !== "quiet";

export function QuotesDesk({ rows, year }: DeskProps) {
  const [showsClosed, setShowsClosed] = useState(false);
  const [wantsWaiting, setWantsWaiting] = useState(false);
  const [showsAll, setShowsAll] = useState(false);
  const [stage, setStage] = useState<Status | null>(null);
  /** The Monday of the week chosen in the chart. */
  const [week, setWeek] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [pointedAt, setPointedAt] = useState<string | null>(null);

  const words = query.trim().toLowerCase();
  const found = rows.filter((row) => `${row.name} ${row.id} ${row.kitchenName}`.toLowerCase().includes(words));
  const open = found.filter((row) => isOpen(row) && (!stage || row.status === stage));
  // A week of the chart holds every quote made in it, also the ones that are still open.
  const closed = found.filter((row) => (week ? row.week === week : !isOpen(row)));
  const listed = showsAll || week || words ? closed : closed.slice(0, LATEST);

  const waiting = open.filter((row) => !needsUs(row));
  // A search or a chosen stage has asked for them already, and with nothing to do they are all there is.
  const showsWaiting = wantsWaiting || Boolean(words || stage) || waiting.length === open.length;

  const groups: QuoteGroup[] = showsClosed
    ? [{ title: week ? `Made ${weekName(week)}` : "Closed, newest first", rows: listed, count: closed.length }]
    : [
        group("Need you", open.filter(needsUs)),
        ...(showsWaiting ? [group(WAITING, waiting)] : []),
      ];

  return (
    <>
      <PageHead title="Quotes">
        <label className="search"><Search /><input placeholder="Search name or finish" aria-label="Search quotes" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <div className="segmented">
          <button aria-pressed={!showsClosed} onClick={() => setShowsClosed(false)}>Open</button>
          <button aria-pressed={showsClosed} onClick={() => setShowsClosed(true)}>Closed</button>
        </div>
      </PageHead>

      {showsClosed
        ? <YearChart weeks={year} chosen={week} onChoose={setWeek} />
        : <OpenMoney rows={rows.filter(isOpen)} stage={stage} onStage={setStage} pointedAt={pointedAt} onPoint={setPointedAt} />}

      <QuoteList
        groups={groups.filter(({ rows: list }) => list.length)}
        pointedAt={pointedAt}
        onPoint={setPointedAt}
      />
      {!groups.some(({ rows: list }) => list.length) && <p className={styles.empty}>{week && !words ? "No quote was made in this week. Choose another one in the chart." : "No quote matches. Try another name, or clear the search."}</p>}
      {!showsClosed && !showsWaiting && <button className="btn" onClick={() => setWantsWaiting(true)}>Show {waiting.length} that wait for the customer or the visit</button>}
      {showsClosed && week && <button className="btn" onClick={() => setWeek(null)}>Show the whole year</button>}
      {showsClosed && !week && listed.length < closed.length && <button className="btn" onClick={() => setShowsAll(true)}>Show all {closed.length} closed quotes</button>}
    </>
  );
}
