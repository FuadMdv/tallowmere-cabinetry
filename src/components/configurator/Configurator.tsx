"use client";

import { ArrowRight, DoorClosed, Rows3 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { boxTitle, Elevation, RUN_NAMES } from "@/components/kitchen/Elevation";
import { KitchenPlan } from "@/components/kitchen/KitchenPlan";
import { useWidth } from "@/components/kitchen/useWidth";
import { kitchenToQuery, type Kitchen } from "@/lib/kitchen";
import { boxesOf, type RunId } from "@/lib/layout";
import { money, moneyRange, priceKitchen, priceMovers, type Prices } from "@/lib/price";
import { Steps } from "./Steps";
import { useKitchen } from "./useKitchen";

const signed = (amount: number) => (amount > 0 ? `+${money(amount)}` : money(amount));

export function Configurator({ start, prices }: { start: Kitchen; prices: Prices }) {
  const { kitchen, drawn, plan, price, problem, last, change } = useKitchen(start, prices);
  const [picked, setPicked] = useState<string | null>("back.base.0");
  const [wall, setWall] = useState<RunId>("back");
  const [area, width] = useWidth<HTMLDivElement>(980);
  // A phone has no room for all walls side by side, so it shows one at a time.
  const isNarrow = width < 640;
  const only = isNarrow ? (plan.runs.some((run) => run.id === wall) ? wall : "back") : undefined;

  const box = boxesOf(plan).find((candidate) => candidate.swapId === picked);
  const swapped = box && {
    ...drawn,
    swaps: drawn.swaps.includes(box.swapId!) ? drawn.swaps.filter((id) => id !== box.swapId) : [...drawn.swaps, box.swapId!],
  };
  const swapCost = swapped ? priceKitchen(swapped, prices).total - price.total : 0;
  const isChanged = !!box && (box.kind === "wall" ? box.doors === 0 : box.drawers === 3);
  const words = box?.kind === "wall" ? ["Doors", "Open shelves"] : ["Doors", "Three drawers"];

  const flip = (wanted: boolean) => {
    if (!swapped || !box || wanted === isChanged) return;
    change(swapped, `${box.width}″ cabinet, ${words[wanted ? 1 : 0].toLowerCase()}`);
  };

  const movers = priceMovers(drawn, prices);

  return (
    <div className="configurator">
      <div className="drawings dots" ref={area}>
        <section className="drawing" aria-label="Front view">
          <div className="drawing-head">
            <h1>Your kitchen, drawn to scale</h1>
            {isNarrow ? (
              <div className="segmented">
                {plan.runs.map((run) => (
                  <button key={run.id} aria-pressed={run.id === only} onClick={() => setWall(run.id)}>{RUN_NAMES[run.id].split(" ")[0]}</button>
                ))}
              </div>
            ) : (
              <p>Click a cabinet to change it.</p>
            )}
          </div>
          <Elevation plan={plan} look={drawn} height={isNarrow ? 220 : 318} only={only} picked={picked} onPick={setPicked} />
        </section>

        <div className="drawing-row">
          <section className="drawing" aria-label="Plan from above">
            <KitchenPlan plan={plan} height={isNarrow ? 340 : 404} picked={picked} onPick={setPicked} />
          </section>

          <div className="drawing-notes sheet">
            <section className="cabinet-card" aria-live="polite">
              {box ? (
                <>
                  <h2>{boxTitle(box).split(",")[0]}, {box.width}″ wide</h2>
                  <div className="segmented wide">
                    <button aria-pressed={!isChanged} onClick={() => flip(false)}><DoorClosed /> {words[0]}</button>
                    <button aria-pressed={isChanged} onClick={() => flip(true)}><Rows3 /> {words[1]}</button>
                  </div>
                  <p>{words[isChanged ? 0 : 1]} here: <b>{signed(swapCost)}</b></p>
                </>
              ) : (
                <>
                  <h2>No cabinet is selected</h2>
                  <p>Click one in a drawing to change its front.</p>
                </>
              )}
            </section>
            {movers.length > 0 && <section className="movers" title="Compared with painted shaker doors and knobs">
              <h2>What moves the price</h2>
              <dl>
                {movers.slice(0, 5).map((mover) => (
                  <div key={mover.label}><dt>{mover.label}</dt><dd>{signed(mover.amount)}</dd></div>
                ))}
              </dl>
            </section>}
          </div>
        </div>
        {plan.notes.length > 0 && <p className="plan-notes">{plan.notes.join(" ")}</p>}
      </div>

      <aside className="choices">
        <div className="price" aria-live="polite">
          <strong>{moneyRange(price)}</strong>
          <p className={problem ? "bad" : undefined}>
            {problem ?? (last ? <>{last.label}: <b>{last.amount ? signed(last.amount) : "same price"}</b></> : "With delivery and install")}
          </p>
        </div>
        <Steps kitchen={kitchen} price={price.total} prices={prices} change={change} />
        <div className="choices-foot">
          {problem ? (
            <button className="btn btn-primary" disabled>Get my quote <ArrowRight /></button>
          ) : (
            <Link className="btn btn-primary" href={`/quote?${kitchenToQuery(drawn)}`}>Get my quote <ArrowRight /></Link>
          )}
        </div>
      </aside>
    </div>
  );
}
