"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Drawer } from "@/components/Drawer";
import { send } from "@/lib/api-client";
import type { Kitchen } from "@/lib/kitchen";
import { moneyRange, type Range } from "@/lib/price";

type SaveQuoteProps = { kitchen: Kitchen; range: Range; onClose: () => void };

/** Asks who the kitchen is for, and opens the new quote. */
export function SaveQuote({ kitchen, range, onClose }: SaveQuoteProps) {
  const router = useRouter();
  const [shown, setShown] = useState(range);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsBusy(true);
    const contact = Object.fromEntries(new FormData(event.currentTarget));
    const saved = await send<{ id: string }>("/api/quotes", { kitchen, shown, contact });
    if (saved.ok) return router.push(`/admin/quotes/${saved.data.id}`);
    if (saved.range) setShown(saved.range);
    setError(saved.error);
    setIsBusy(false);
  };

  return (
    <Drawer title={moneyRange(shown)} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label className="field">Name<input name="name" autoComplete="off" required minLength={2} maxLength={80} /></label>
        <label className="field">Email<input name="email" type="email" autoComplete="off" required maxLength={120} /></label>
        <label className="field">Street and district<input name="area" placeholder="Mill Street, Riverside" required minLength={3} maxLength={120} /></label>
        <label className="field">Note<textarea name="note" rows={3} maxLength={400} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary" disabled={isBusy}>Save the quote</button>
        <small>This is a demo. Please use a made-up name and email.</small>
      </form>
    </Drawer>
  );
}
