"use client";

import { Check, ChevronRight, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Drawer } from "@/components/Drawer";
import type { ReadyQuote } from "@/lib/home";
import { money, priceKitchen } from "@/lib/price";
import { FinalQuoteLetter } from "../FinalQuoteLetter";
import { PriceAfterVisit } from "./PriceAfterVisit";
import styles from "./quote-card.module.css";

type CardProps = { ready: ReadyQuote; isSent: boolean; onSent: () => void };

/** The measured quote: what the visit changed, and the letter to send. */
export function QuoteToSend({ ready, isSent, onSent }: CardProps) {
  const [opened, setOpened] = useState<"letter" | "price" | null>(null);
  const close = () => setOpened(null);
  const { total } = priceKitchen(ready.measured, ready.prices);
  const designed = priceKitchen(ready.designed, ready.prices).total;
  const change = total - designed;

  return (
    <>
      <h2><Link href={`/admin/quotes/${ready.id}`}>{ready.name}</Link></h2>
      <p>{ready.kitchenName}</p>
      <strong className={styles.price}>{money(total)}</strong>
      <dl className={styles.facts}>
        <div><dt>Price of the design</dt><dd>{money(designed)}</dd></div>
        <div><dt>Changed by the visit</dt><dd><button onClick={() => setOpened("price")}>{change > 0 && "+"}{money(change)} <ChevronRight /></button></dd></div>
      </dl>
      {isSent
        ? <p className={styles.sent} role="status"><Check /> Sent to {ready.name}</p>
        : <button className={`btn btn-primary ${styles.act}`} onClick={() => setOpened("letter")}><Mail /> Review and send</button>}

      {opened === "price" && <Drawer title="Price after the visit" onClose={close}><PriceAfterVisit ready={ready} /></Drawer>}
      {opened === "letter" && (
        <Drawer title="Final quote" onClose={close}>
          <FinalQuoteLetter quoteId={ready.id} email={ready.email} onDone={() => { close(); onSent(); }} />
        </Drawer>
      )}
    </>
  );
}
