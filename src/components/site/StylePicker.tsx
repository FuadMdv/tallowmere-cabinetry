"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DoorPicture } from "@/components/kitchen/DoorPicture";
import { DEFAULT_KITCHEN, DOORS, kitchenToQuery, type Door, type Finish } from "@/lib/kitchen";
import { money, priceKitchen, type Prices } from "@/lib/price";
import { REFERENCE_KITCHEN } from "@/lib/price-books";
import { FinishRow } from "./FinishRow";

const ABOUT: Record<Door, string> = {
  slab: "Nothing breaks the surface. For modern rooms.",
  shaker: "The square frame hides small knocks, and the plain panel wipes clean.",
  beadboard: "Narrow grooves, for cottages and porches.",
  inset: "The door closes flush with the frame. It takes the most hand work.",
};

/** One large door. The names beside it choose the style, the samples below choose the finish. */
export function StylePicker({ prices, start }: { prices: Prices; start: Door }) {
  const [door, setDoor] = useState(start);
  const [finish, setFinish] = useState<Finish>(DEFAULT_KITCHEN.finish);
  const { low } = priceKitchen({ ...REFERENCE_KITCHEN, door, finish }, prices);
  return (
    <section className="style-picker">
      <div className="dots"><DoorPicture door={door} finish={finish} /></div>
      <div className="style-panel">
        <h1>Door styles</h1>
        <div className="style-names" role="group" aria-label="Door style">
          {(Object.keys(DOORS) as Door[]).map((key) => <button key={key} className="big" aria-pressed={key === door} onClick={() => setDoor(key)}>{DOORS[key].name}</button>)}
        </div>
        <p className="lead">{ABOUT[door]}</p>
        <FinishRow chosen={finish} onChoose={setFinish} />
        <p>From <b>{money(low)}</b> for an L of 10′ by 8′, with install</p>
        <Link className="btn btn-primary" href={`/configurator?${kitchenToQuery({ ...DEFAULT_KITCHEN, door, finish })}`}>Try it in your kitchen <ArrowRight /></Link>
      </div>
    </section>
  );
}
