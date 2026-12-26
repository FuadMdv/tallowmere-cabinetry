import { CalendarClock, Mail, Phone, Ruler, Undo2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { Task, WaitingQuote } from "@/lib/home";
import { money } from "@/lib/price";
import styles from "./quote-card.module.css";

const TASKS: Record<Task, { action: string; Icon: LucideIcon }> = {
  call: { action: "Open to call", Icon: Phone },
  send: { action: "Open to send", Icon: Mail },
  measure: { action: "Enter the sizes", Icon: Ruler },
  visit: { action: "Choose a visit", Icon: CalendarClock },
  refund: { action: "Send it back", Icon: Undo2 },
};

/** A quote whose next step happens on its own page. */
export function WaitingCard({ quote: { id, name, kitchenName, task, step, value, days } }: { quote: WaitingQuote }) {
  const { action, Icon } = TASKS[task];
  return (
    <>
      <h2>{name}</h2>
      <p>{kitchenName}</p>
      <strong className={styles.price}>{money(value)}</strong>
      <dl className={styles.facts}>
        <div><dt>Next step</dt><dd>{step}</dd></div>
        <div><dt>Waiting</dt><dd>{days === 1 ? "1 day" : `${days} days`}</dd></div>
      </dl>
      <Link href={`/admin/quotes/${id}`} className={`btn btn-primary ${styles.act}`}><Icon /> {action}</Link>
    </>
  );
}
