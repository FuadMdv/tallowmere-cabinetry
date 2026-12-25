"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { longDate, TODAY } from "@/lib/clock";
import type { HomeView } from "@/lib/home";
import styles from "./OfficeHome.module.css";
import { QuoteToSend } from "./QuoteToSend";
import { SalesCard } from "./SalesCard";
import { WaitingList } from "./WaitingList";

export function OfficeHome({ firstName, view }: { firstName: string; view: HomeView }) {
  const { toDo, sales, ready, waiting } = view;
  const [sentTo, setSentTo] = useState<string | null>(null);
  return (
    <div className={styles.home}>
      <header className={styles.head}>
        <div>
          <h1>Good morning, {firstName}</h1>
          <p>{longDate(TODAY)}. {toDo} {toDo === 1 ? "quote needs" : "quotes need"} you.</p>
        </div>
        <Link href="/configurator" className="btn"><Plus /> <span>New design</span></Link>
      </header>
      <SalesCard sales={sales} />
      <WaitingList quotes={waiting} />
      <QuoteToSend ready={ready} sentTo={sentTo} onSent={setSentTo} />
    </div>
  );
}
