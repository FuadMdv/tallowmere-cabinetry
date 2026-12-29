"use client";

import { CalendarClock, Check, ExternalLink, Mail, Ruler, Undo2, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { VisitTimes } from "@/components/VisitTimes";
import { Drawer } from "@/components/Drawer";
import { KitchenPlan } from "@/components/kitchen/KitchenPlan";
import type { ActionName } from "@/lib/quotes";
import type { Slot } from "@/lib/visits";
import type { finalQuoteEmail, QuoteDetail } from "@/lib/views";
import { FinalQuoteLetter } from "../FinalQuoteLetter";
import { MeasureForm, planWhileMeasuring } from "../MeasureForm";
import { useAction } from "../useAction";

type ActionsProps = { quote: QuoteDetail; email: ReturnType<typeof finalQuoteEmail> | null };

// Left to right: rare steps first, the usual next step last and in color.
const BUTTONS: { action: ActionName; label: string; icon: ReactNode; isMain?: boolean }[] = [
  { action: "refund", label: "Send deposit back", icon: <Undo2 /> },
  { action: "lose", label: "Close as lost", icon: <X /> },
  { action: "move-visit", label: "Move visit", icon: <CalendarClock /> },
  { action: "measure", label: "Enter sizes", icon: <Ruler />, isMain: true },
  { action: "mark-sent", label: "Send final quote", icon: <Mail />, isMain: true },
  { action: "win", label: "Customer said yes", icon: <Check />, isMain: true },
];

export function QuoteActions({ quote, email }: ActionsProps) {
  const [open, setOpen] = useState<ActionName | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [reason, setReason] = useState("");
  const [measured, setMeasured] = useState(quote.kitchen);
  const { act, error, isBusy } = useAction(quote.id, () => setOpen(null));
  const problem = error && <p className="form-error" role="alert">{error}</p>;
  const title = BUTTONS.find((button) => button.action === open)?.label ?? "";

  return (
    <>
      {quote.customerPage && <a className="btn btn-primary" href={quote.customerPage} target="_blank"><ExternalLink /> Customer’s page</a>}
      {BUTTONS.filter(({ action }) => quote.actions.includes(action)).map(({ action, label, icon, isMain }) => (
        <button key={action} className={isMain ? "btn btn-primary" : "btn"} disabled={isBusy} onClick={() => (action === "win" ? act({ action }) : setOpen(action))}>
          {icon} {label}
        </button>
      ))}
      {open && (
        <Drawer title={title} onClose={() => setOpen(null)}>
          {open === "measure" && (
            <>
              <KitchenPlan plan={planWhileMeasuring(measured, quote.kitchen)} height={270} />
              <MeasureForm quoteId={quote.id} kitchen={quote.kitchen} measured={measured} onChange={setMeasured} onDone={() => setOpen(null)} />
            </>
          )}
          {open === "mark-sent" && email && <FinalQuoteLetter quoteId={quote.id} email={email} onDone={() => setOpen(null)} />}
          {open === "move-visit" && (
            <div className="drawer-form">
              <VisitTimes chosen={slot} onChoose={setSlot} />
              <button className="btn btn-primary" disabled={!slot || isBusy} onClick={() => slot && act({ action: "move-visit", slot })}><CalendarClock /> Move the visit</button>
              <small>Tell the customer about the new time.</small>
              {problem}
            </div>
          )}
          {open === "lose" && (
            <div className="drawer-form">
              <label className="field">Why did they say no?<textarea rows={3} maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
              <button className="btn btn-primary" disabled={reason.trim().length < 3 || isBusy} onClick={() => act({ action: "lose", reason })}><X /> Close the quote</button>
              {problem}
            </div>
          )}
          {open === "refund" && (
            <div className="drawer-form">
              <p>{quote.contact.name} gets the $250 back. The visit time becomes free and the quote closes. You cannot undo this.</p>
              <button className="btn btn-primary" disabled={isBusy} onClick={() => act({ action: "refund" })}><Undo2 /> Send $250 back</button>
              {problem}
            </div>
          )}
        </Drawer>
      )}
    </>
  );
}
