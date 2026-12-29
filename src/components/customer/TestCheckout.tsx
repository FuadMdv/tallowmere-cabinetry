"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/api-client";

type TestCheckoutProps = { quoteKey: string; quoteId: string; visit: string };

export function TestCheckout({ quoteKey, quoteId, visit }: TestCheckoutProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const pay = async () => {
    setIsBusy(true);
    const answer = await send("/api/test-checkout", { key: quoteKey });
    if (answer.ok) return router.push(`/quote/${quoteKey}?paid=1`);
    setError(answer.error);
    setIsBusy(false);
  };
  return (
    <div className="test-checkout">
      <h1 className="medium">Refundable design deposit</h1>
      <p>Test checkout. No card is asked for and no money moves.</p>
      <dl>
        <div><dt>Quote</dt><dd>{quoteId}</dd></div>
        <div><dt>Measure visit</dt><dd>{visit}</dd></div>
        <div><dt>To pay</dt><dd><b>$250.00</b></dd></div>
      </dl>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-primary" onClick={pay} disabled={isBusy}>Pay $250 in test mode</button>
      <Link className="text-link" href={`/quote/${quoteKey}`}>Back to the quote</Link>
    </div>
  );
}
