"use client";

import { Elevation } from "@/components/kitchen/Elevation";
import { useWidth } from "@/components/kitchen/useWidth";
import { FINISHES, type Kitchen } from "@/lib/kitchen";
import { planKitchen } from "@/lib/layout";
import { boxPrice, money, type Prices } from "@/lib/price";

/** The sample kitchen with its price on every cabinet. It has no handles, so they do not cross the prices. */
export function PricedKitchen({ kitchen, prices }: { kitchen: Kitchen; prices: Prices }) {
  const [area, width] = useWidth<HTMLDivElement>(708);
  const plan = planKitchen(kitchen);
  const factor = prices[kitchen.door] * prices[FINISHES[kitchen.finish].kind];
  // A phone gets one wall under the other, so the prices still fit on the cabinets.
  const walls = width < 560 ? plan.runs.map((run) => run.id) : [undefined];
  return (
    <div ref={area}>
      {walls.map((wall) => (
        <Elevation key={wall ?? "all"} only={wall} plan={plan} look={{ ...kitchen, hardware: "push" }} height={360} noteFor={(box) => money(Math.round(boxPrice(box, prices) * factor))} />
      ))}
    </div>
  );
}
