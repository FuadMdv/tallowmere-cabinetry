"use client";

import { Check, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHead } from "@/components/ui";
import { send } from "@/lib/api-client";
import { addDays, TODAY } from "@/lib/clock";
import { DOORS, FINISHES, type Door, type Finish } from "@/lib/kitchen";
import { money, priceKitchen, type PriceKey, type Prices } from "@/lib/price";
import { bookOn, REFERENCE_KITCHEN, type PriceBook } from "@/lib/price-books";
import { PriceList } from "./PriceList";
import { PricedKitchen } from "./PricedKitchen";
import { VersionList } from "./VersionList";
import styles from "./PriceBookDesk.module.css";

type DeskProps = { books: PriceBook[]; used: Record<string, number>; canEdit: boolean };
type Draft = { prices: Prices; startsOn: string; note: string };

/** One finish for each price group: paint, oak, walnut. */
const SAMPLE_FINISHES: Finish[] = ["chalk", "oak", "walnut"];

export function PriceBookDesk({ books, used, canEdit }: DeskProps) {
  const router = useRouter();
  const current = bookOn(books, TODAY);
  const [version, setVersion] = useState(current.version);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [door, setDoor] = useState<Door>("shaker");
  const [finish, setFinish] = useState<Finish>("chalk");
  const [error, setError] = useState<string | null>(null);

  const index = books.findIndex((book) => book.version === version);
  const book = books[index];
  const prices = draft?.prices ?? book.prices;
  // A draft is compared with today's prices, an old version with the one before it.
  const before = draft ? current : books[index - 1];
  const kitchen = { ...REFERENCE_KITCHEN, door, finish };
  const total = priceKitchen(kitchen, prices).total;
  const change = total - priceKitchen(kitchen, current.prices).total;

  const startDraft = () => {
    setVersion(current.version);
    setDraft({ prices: current.prices, startsOn: addDays(TODAY, 5), note: "" });
  };
  const throwAway = () => {
    setDraft(null);
    setError(null);
  };
  const setPrice = (key: PriceKey, value: number) => draft && setDraft({ ...draft, prices: { ...draft.prices, [key]: value } });
  const publish = async () => {
    if (!draft) return;
    const answer = await send("/api/admin/price-books", draft);
    if (answer.ok) return router.refresh();
    setError(answer.error);
  };

  return (
    <>
      <PageHead title={draft ? "New price book" : "Price book"} note={draft && "Old quotes keep their own prices."}>
        {canEdit && !draft && <button className="btn btn-primary" onClick={startDraft}><Plus /> New version</button>}
        {draft && <button className="btn" onClick={throwAway}><X /> Throw away</button>}
      </PageHead>

      <div className={styles.desk}>
        <PriceList prices={prices} before={before?.prices} onChange={draft ? setPrice : undefined} />

        <div className={styles.effect}>
          <div className={styles.total}>
            <strong>{money(total)}</strong>
            <p>
              for an L of 10′ by 8′ with install
              {draft && <><br />{change === 0 ? "the same as today" : <><b>{change > 0 ? "+" : ""}{money(change)}</b> against today</>}</>}
            </p>
          </div>
          <PricedKitchen kitchen={kitchen} prices={prices} />
          <div className={styles.looks}>
            <div className="segmented">
              {(Object.keys(DOORS) as Door[]).map((key) => <button key={key} aria-pressed={key === door} onClick={() => setDoor(key)}>{DOORS[key].name}</button>)}
            </div>
            <div className="segmented">
              {SAMPLE_FINISHES.map((key) => <button key={key} aria-pressed={key === finish} onClick={() => setFinish(key)}>{FINISHES[key].kind === "painted" ? "Paint" : FINISHES[key].name}</button>)}
            </div>
          </div>

          {draft ? (
            <div className={styles.publish}>
              <label className="field">Starts on<input type="date" min={TODAY} value={draft.startsOn} onChange={(e) => setDraft({ ...draft, startsOn: e.target.value })} /></label>
              <label className="field">Why prices change<input value={draft.note} maxLength={120} placeholder="Walnut went up" onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></label>
              <button className="btn btn-primary" disabled={draft.note.trim().length < 3 || !draft.startsOn} onClick={publish}><Check /> Publish</button>
              {error && <p className="form-error" role="alert">{error}</p>}
            </div>
          ) : (
            <VersionList books={books} used={used} kitchen={kitchen} chosen={version} onChoose={setVersion} />
          )}
        </div>
      </div>
    </>
  );
}
