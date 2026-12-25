import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { send } from "@/lib/api-client";
import type { QuoteAction } from "@/lib/quotes";

/** Sends one step of a quote to the server and shows the page again with the result. */
export function useAction(quoteId: string, onDone: () => void) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const act = async (action: QuoteAction) => {
    setIsBusy(true);
    setError(null);
    const answer = await send(`/api/admin/quotes/${quoteId}`, action, "PATCH");
    if (!answer.ok) {
      setIsBusy(false);
      return setError(answer.error);
    }
    // One transition, so the message and the new data appear together.
    startTransition(() => {
      setIsBusy(false);
      onDone();
      router.refresh();
    });
  };
  return { act, error, isBusy };
}
