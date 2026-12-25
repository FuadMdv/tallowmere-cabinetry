"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { send } from "@/lib/api-client";
import { clockTime, shortDate } from "@/lib/clock";
import type { Kitchen } from "@/lib/kitchen";
import type { Range } from "@/lib/price";
import type { Slot } from "@/lib/visits";
import { VisitTimes } from "./VisitTimes";

type QuoteFormProps = { kitchen: Kitchen; shown: Range; onNewRange: (range: Range) => void };

export function QuoteForm({ kitchen, shown, onNewRange }: QuoteFormProps) {
  const router = useRouter();
  const [slot, setSlot] = useState<Slot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  // Kept after the first try, so a second click on "Pay" does not make a second quote.
  const [savedKey, setSavedKey] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const wantsVisit = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "visit";
    if (wantsVisit && !slot) return setError("Choose a time for the visit first.");
    setError(null);
    setIsBusy(true);
    const fields = Object.fromEntries(new FormData(event.currentTarget));

    let key = savedKey;
    if (!key) {
      const saved = await send<{ key: string }>("/api/quotes", { kitchen, shown, contact: fields });
      if (!saved.ok) {
        if (saved.range) onNewRange(saved.range);
        setIsBusy(false);
        return setError(saved.error);
      }
      key = saved.data.key;
      setSavedKey(key);
    }
    if (!wantsVisit) return router.push(`/quote/${key}`);

    const checkout = await send<{ url: string }>("/api/checkout", { key, slot });
    if (checkout.ok) return window.location.assign(checkout.data.url);
    setIsBusy(false);
    setError(checkout.error);
  };

  return (
    <form className="form" onSubmit={submit}>
      <h2>Book the measure visit</h2>
      <VisitTimes chosen={slot} onChoose={setSlot} />
      <div className="field-pair">
        <label className="field">Name<input name="name" autoComplete="off" required minLength={2} maxLength={80} readOnly={!!savedKey} /></label>
        <label className="field">Email<input name="email" type="email" autoComplete="off" required maxLength={120} readOnly={!!savedKey} /></label>
      </div>
      <label className="field">Street and district<input name="area" placeholder="Mill Street, Riverside" required minLength={3} maxLength={120} readOnly={!!savedKey} /></label>
      <label className="field">Anything we should know?<textarea name="note" rows={2} maxLength={400} readOnly={!!savedKey} /></label>
      <small>This is a demo. Please use a made-up name and email. No real money is taken.</small>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-primary" name="then" value="visit" disabled={isBusy}>
        Pay $250 deposit{slot ? `, ${shortDate(slot.date)} at ${clockTime(slot.time)}` : ""}
      </button>
      <small>The deposit comes off the price. If you decide not to build, we send it back.</small>
      <button className="text-link" name="then" value="save" disabled={isBusy}>Save the quote without a visit</button>
    </form>
  );
}
