"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Elevation } from "@/components/kitchen/Elevation";
import { useWidth } from "@/components/kitchen/useWidth";
import { DEFAULT_KITCHEN, DOORS, kitchenToQuery, type Door, type Finish } from "@/lib/kitchen";
import { feet, fitToRoom, planKitchen, SIZE_LIMITS } from "@/lib/layout";
import { moneyRange, priceKitchen, type Prices } from "@/lib/price";
import { FinishRow } from "./FinishRow";

const [SHORTEST, LONGEST] = SIZE_LIMITS.l.width!;

/** The real price builder with its three strongest choices. It uses the same drawing and the same price rules as the configurator. */
export function PriceBuilder({ prices }: { prices: Prices }) {
  const [width, setWidth] = useState(DEFAULT_KITCHEN.sizes.width);
  const [door, setDoor] = useState<Door>(DEFAULT_KITCHEN.door);
  const [finish, setFinish] = useState<Finish>(DEFAULT_KITCHEN.finish);
  const [area, areaWidth] = useWidth<HTMLDivElement>(1376);
  const isNarrow = areaWidth < 640;
  const kitchen = fitToRoom({ ...DEFAULT_KITCHEN, door, finish, sizes: { ...DEFAULT_KITCHEN.sizes, width } });

  return (
    <section className="dots">
      <div className="builder">
      <div className="builder-head">
        <h1 className="big">Your kitchen has a price. See it now.</h1>
        <div>
          <strong aria-live="polite">{moneyRange(priceKitchen(kitchen, prices))}</strong>
          <Link href={`/configurator?${kitchenToQuery(kitchen)}`} className="btn btn-primary">Design your kitchen <ArrowRight /></Link>
        </div>
      </div>

      {/* The frame keeps its height, so nothing below moves while the wall grows. */}
      <div className="builder-drawing" ref={area}>
        <Elevation plan={planKitchen(kitchen)} look={kitchen} height={isNarrow ? 170 : 400} only={isNarrow ? "back" : undefined} />
      </div>

      <div className="builder-choices sheet">
        <label className="wall-slider">
          <span>Back wall <b>{feet(width)}</b></span>
          <input type="range" min={SHORTEST} max={LONGEST} step={3} value={width} onChange={(e) => setWidth(Number(e.target.value))} />
        </label>
        <div className="segmented" role="group" aria-label="Doors">
          {(Object.keys(DOORS) as Door[]).map((key) => <button key={key} aria-pressed={key === door} onClick={() => setDoor(key)}>{DOORS[key].name}</button>)}
        </div>
        <FinishRow chosen={finish} onChoose={setFinish} />
      </div>
      </div>
    </section>
  );
}
