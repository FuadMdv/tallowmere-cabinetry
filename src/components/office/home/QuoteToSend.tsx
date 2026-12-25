"use client";

import { ChevronRight, FileCheck, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Drawer } from "@/components/Drawer";
import type { ReadyQuote } from "@/lib/home";
import { money, priceKitchen } from "@/lib/price";
import { FinalQuoteLetter } from "../FinalQuoteLetter";
import cards from "./cards.module.css";
import { PriceAfterVisit } from "./PriceAfterVisit";
import styles from "./QuoteToSend.module.css";

type CardProps = { ready: ReadyQuote | null; sentTo: string | null; onSent: (name: string) => void };

/** The one quote that waits for a decision. */
export function QuoteToSend({ ready, sentTo, onSent }: CardProps) {
  return (
    <section className={cards.tray} aria-label="Ready to send">
      <header>
        <h2><FileCheck /> Ready to send</h2>
        <p role="status">{sentTo && `Sent to ${sentTo}`}</p>
      </header>
      <div className={cards.sheet}>
        {ready ? <ReadyQuoteFacts key={ready.id} ready={ready} onSent={() => onSent(ready.name)} /> : <p>Every measured kitchen has its final quote. The next one appears here after a visit.</p>}
      </div>
    </section>
  );
}

function ReadyQuoteFacts({ ready, onSent }: { ready: ReadyQuote; onSent: () => void }) {
  const [opened, setOpened] = useState<"letter" | "price" | null>(null);
  const close = () => setOpened(null);
  const { total } = priceKitchen(ready.measured, ready.prices);
  const designed = priceKitchen(ready.designed, ready.prices).total;
  const change = total - designed;

  return (
    <>
      <div className={styles.head}>
        <div>
          <h3><Link href={`/admin/quotes/${ready.id}`}>{ready.name}</Link></h3>
          <p>{ready.kitchenName}</p>
        </div>
        <strong>{money(total)}</strong>
      </div>
      <dl className={styles.facts}>
        <div><dt>Price of the design</dt><dd>{money(designed)}</dd></div>
        <div><dt>Changed by the visit</dt><dd><button onClick={() => setOpened("price")}>{change > 0 && "+"}{money(change)} <ChevronRight /></button></dd></div>
      </dl>
      <button className={`btn btn-primary ${styles.send}`} onClick={() => setOpened("letter")}><Mail /> Review and send</button>

      {opened === "price" && <Drawer title="Price after the visit" onClose={close}><PriceAfterVisit ready={ready} /></Drawer>}
      {opened === "letter" && (
        <Drawer title="Final quote" onClose={close}>
          <FinalQuoteLetter quoteId={ready.id} email={ready.email} onDone={() => { close(); onSent(); }} />
        </Drawer>
      )}
    </>
  );
}
