import { answer, currentPerson, readBody } from "@/lib/http";
import { actionSchema } from "@/lib/quotes";
import { actOnQuote } from "@/lib/shop";
import { getStore } from "@/lib/store";

export const PATCH = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  answer(async () => {
    const action = await readBody(request, actionSchema);
    const quote = await actOnQuote(getStore(), await currentPerson(), (await params).id, action);
    // Only the new status: the measurer may call this and must not get prices back.
    return { id: quote.id, status: quote.status };
  });
