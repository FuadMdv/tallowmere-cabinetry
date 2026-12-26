"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Elevation } from "@/components/kitchen/Elevation";
import { longDate, TODAY } from "@/lib/clock";
import type { HomeView, WaitingQuote } from "@/lib/home";
import { planKitchen } from "@/lib/layout";
import { KitchenStrip } from "./KitchenStrip";
import styles from "./OfficeHome.module.css";
import { QuoteToSend } from "./QuoteToSend";
import { SalesCard } from "./SalesCard";
import { WaitingCard } from "./WaitingCard";

const headline = (quote?: WaitingQuote, isSent?: boolean) => {
  if (!quote) return "Nobody is waiting";
  const first = quote.name.split(" ")[0];
  if (isSent) return `${first}’s quote is on its way`;
  if (quote.task === "send") return `${first}’s kitchen is measured and priced`;
  if (quote.task === "measure") return `${first}’s kitchen needs its sizes`;
  if (quote.task === "refund") return `${first} paid twice`;
  if (quote.task === "visit") return `${first}’s kitchen needs a visit`;
  return `${first} has not answered yet`;
};

/** The kitchen that needs an answer, drawn to scale. The others wait in a strip under it. */
export function OfficeHome({ view: { sales, ready, queue } }: { view: HomeView }) {
  const [chosenId, setChosenId] = useState(queue[0]?.id);
  const [sentId, setSentId] = useState<string | null>(null);
  const chosen = queue.find((quote) => quote.id === chosenId) ?? queue[0];
  const canSend = ready !== null && chosen?.id === ready.id;
  return (
    <div className={styles.home}>
      <header className={styles.head}>
        <div>
          <h1>{headline(chosen, sentId === chosen?.id)}</h1>
          <p>{longDate(TODAY)}. {queue.length} {queue.length === 1 ? "quote needs" : "quotes need"} you.</p>
        </div>
        <Link href="/configurator" className="btn"><Plus /> <span>New design</span></Link>
      </header>
      {chosen && (
        <section className={styles.scene} aria-label="Quotes that need you">
          <div className={styles.drawing} key={chosen.id}><Elevation plan={planKitchen(chosen.kitchen)} look={chosen.kitchen} height={330} /></div>
          <div className={styles.card}>
            {canSend ? <QuoteToSend ready={ready} isSent={sentId === ready.id} onSent={() => setSentId(ready.id)} /> : <WaitingCard key={chosen.id} quote={chosen} />}
          </div>
          <KitchenStrip quotes={queue} chosenId={chosen.id} onChoose={setChosenId} />
        </section>
      )}
      <SalesCard sales={sales} />
    </div>
  );
}
