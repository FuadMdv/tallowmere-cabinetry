import { CalendarClock, Clock, Mail, Phone, Ruler, Undo2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { Task, WaitingQuote } from "@/lib/home";
import { money } from "@/lib/price";
import cards from "./cards.module.css";
import styles from "./WaitingList.module.css";

/** Four fit beside the quote to send; the Quotes page has the rest. */
const SHOWN = 4;
const TASK_ICONS: Record<Task, LucideIcon> = { call: Phone, send: Mail, measure: Ruler, visit: CalendarClock, refund: Undo2 };

export function WaitingList({ quotes }: { quotes: WaitingQuote[] }) {
  return (
    <section className={cards.tray} aria-label="Waiting for you">
      <header>
        <h2><Clock /> Waiting for you</h2>
        <Link href="/admin/quotes">All quotes</Link>
      </header>
      {quotes.length === 0 && <p className={cards.sheet}>Nobody else is waiting.</p>}
      {quotes.length > 0 && (
        <ul className={`${cards.sheet} ${styles.list}`}>
          {quotes.slice(0, SHOWN).map(({ id, name, task, step, value, days }) => {
            const Icon = TASK_ICONS[task];
            return (
              <li key={id}>
                <Link href={`/admin/quotes/${id}`}>
                  <Icon />
                  <b>{name}</b>
                  <span>{step}</span>
                  <strong>{money(value)}</strong>
                  <small>{days === 1 ? "1 day" : `${days} days`}</small>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
