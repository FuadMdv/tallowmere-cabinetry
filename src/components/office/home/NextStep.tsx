"use client";

import { CalendarClock, Mail, Phone, Receipt, Ruler, Undo2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Drawer } from "@/components/Drawer";
import type { ReadyQuote, Task, WaitingQuote } from "@/lib/home";
import { FinalQuoteLetter } from "../FinalQuoteLetter";
import styles from "./OfficeHome.module.css";
import { PriceAfterVisit } from "./PriceAfterVisit";

const TASKS: Record<Task, { action: string; Icon: LucideIcon }> = {
  call: { action: "Open to call", Icon: Phone },
  send: { action: "Open to send", Icon: Mail },
  measure: { action: "Enter the sizes", Icon: Ruler },
  visit: { action: "Choose a visit", Icon: CalendarClock },
  refund: { action: "Send it back", Icon: Undo2 },
};

type NextStepProps = { quote: WaitingQuote; ready: ReadyQuote | null; onSent: () => void };

/** The one button of the screen. A measured quote goes out from here; any other step has its own page. */
export function NextStep({ quote: { id, task }, ready, onSent }: NextStepProps) {
  const [opened, setOpened] = useState<"letter" | "price" | null>(null);
  const close = () => setOpened(null);
  if (!ready) {
    const { action, Icon } = TASKS[task];
    return <div className={styles.actions}><Link href={`/admin/quotes/${id}`} className="btn btn-primary"><Icon /> {action}</Link></div>;
  }
  return (
    <div className={styles.actions}>
      <button className="btn" onClick={() => setOpened("price")}><Receipt /> What the visit changed</button>
      <button className="btn btn-primary" onClick={() => setOpened("letter")}><Mail /> Review and send</button>
      {opened === "price" && <Drawer title="Price after the visit" onClose={close}><PriceAfterVisit ready={ready} /></Drawer>}
      {opened === "letter" && (
        <Drawer title="Final quote" onClose={close}>
          <FinalQuoteLetter quoteId={id} email={ready.email} onDone={() => { close(); onSent(); }} />
        </Drawer>
      )}
    </div>
  );
}
