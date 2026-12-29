import { useMemo, useState } from "react";
import type { Kitchen } from "@/lib/kitchen";
import { planKitchen } from "@/lib/layout";
import { priceKitchen, type Prices } from "@/lib/price";

export type Change = (next: Kitchen, label: string) => void;

/**
 * Holds the kitchen on screen. While a typed size is out of range, `kitchen` keeps the new numbers and
 * `drawn` stays on the last kitchen that can be built, so the drawing never breaks.
 */
export function useKitchen(start: Kitchen, prices: Prices) {
  const [kitchen, setKitchen] = useState(start);
  const [drawn, setDrawn] = useState(start);
  const [last, setLast] = useState<{ label: string; amount: number } | null>(null);

  const plan = useMemo(() => planKitchen(drawn), [drawn]);
  const price = useMemo(() => priceKitchen(drawn, prices), [drawn, prices]);
  const problem = useMemo(() => planKitchen(kitchen).problems[0] ?? null, [kitchen]);

  const change: Change = (next, label) => {
    setKitchen(next);
    if (planKitchen(next).problems.length) return;
    setDrawn(next);
    setLast({ label, amount: priceKitchen(next, prices).total - price.total });
  };

  return { kitchen, drawn, plan, price, problem, last, change };
}
