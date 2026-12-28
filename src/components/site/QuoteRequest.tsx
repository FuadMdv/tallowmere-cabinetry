"use client";

import Link from "next/link";
import { useState } from "react";
import { Elevation } from "@/components/kitchen/Elevation";
import { kitchenToQuery, type Kitchen } from "@/lib/kitchen";
import { planKitchen } from "@/lib/layout";
import { moneyRange, type Range } from "@/lib/price";
import { KitchenFacts } from "./KitchenFacts";
import { QuoteForm } from "./QuoteForm";

export function QuoteRequest({ kitchen, range }: { kitchen: Kitchen; range: Range }) {
  const [shown, setShown] = useState(range);
  return (
    <div className="quote-page">
      <div className="dots">
        <h1 className="medium">Your kitchen, ready to measure</h1>
        <div className="quote-range">
          <strong>{moneyRange(shown)}</strong>
          <p className="lead">With delivery and install. The final price comes after we measure.</p>
        </div>
        <Elevation plan={planKitchen(kitchen)} look={kitchen} height={400} />
        <KitchenFacts kitchen={kitchen} />
        <Link className="text-link" href={`/configurator?${kitchenToQuery(kitchen)}`}>Change the kitchen</Link>
      </div>
      <QuoteForm kitchen={kitchen} shown={shown} onNewRange={setShown} />
    </div>
  );
}
