import { answer, requirePerson, readBody } from "@/lib/http";
import { can } from "@/lib/people";
import { RuleError } from "@/lib/quotes";
import { createQuote, newQuoteSchema } from "@/lib/shop";
import { getStore } from "@/lib/store";

export const POST = (request: Request) =>
  answer(async () => {
    if (!can(await requirePerson(), "make-quote")) throw new RuleError("Your role cannot do this.", 403);
    const quote = await createQuote(getStore(), await readBody(request, newQuoteSchema));
    return { id: quote.id, key: quote.key };
  });
