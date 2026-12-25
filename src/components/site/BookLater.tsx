"use client";

import { useState } from "react";
import { send } from "@/lib/api-client";
import type { Slot } from "@/lib/visits";
import { VisitTimes } from "./VisitTimes";

/** Books a visit for a quote that was saved before, or whose payment page was closed. */
export function BookLater({ quoteKey }: { quoteKey: string }) {
  const [slot, setSlot] = useState<Slot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const pay = async () => {
    if (!slot) return setError("Choose a time for the visit first.");
    setIsBusy(true);
    const answer = await send<{ url: string }>("/api/checkout", { key: quoteKey, slot });
    if (answer.ok) return window.location.assign(answer.data.url);
    setError(answer.error);
    setIsBusy(false);
  };
  return (
    <div className="form">
      <h2>Book the measure visit</h2>
      <VisitTimes chosen={slot} onChoose={setSlot} />
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-primary" onClick={pay} disabled={isBusy}>Pay $250 deposit</button>
      <small>The deposit comes off the price. If you decide not to build, we send it back.</small>
    </div>
  );
}
