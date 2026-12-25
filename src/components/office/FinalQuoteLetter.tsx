"use client";

import { Check, Mail } from "lucide-react";
import type { finalQuoteEmail } from "@/lib/views";
import { useAction } from "./useAction";

type LetterProps = { quoteId: string; email: ReturnType<typeof finalQuoteEmail>; onDone: () => void };

/** The drafted final quote. A person reads it, sends it from their own mail app and then says so here. */
export function FinalQuoteLetter({ quoteId, email, onDone }: LetterProps) {
  const { act, error, isBusy } = useAction(quoteId, onDone);
  const mailLink = `mailto:${email.to}?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(email.body)}`;
  return (
    <div className="drawer-form">
      <p className="quiet">To {email.to}</p>
      <p><b>{email.subject}</b></p>
      <pre className="email-draft">{email.body}</pre>
      <a className="btn" href={mailLink}><Mail /> Open in my mail app</a>
      <button className="btn btn-primary" disabled={isBusy} onClick={() => act({ action: "mark-sent" })}><Check /> I have sent it</button>
      <small>This program does not send mail. You read it and send it yourself.</small>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
