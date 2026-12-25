import { answer, readBody } from "@/lib/http";
import { createQuote, newQuoteSchema } from "@/lib/shop";
import { getStore } from "@/lib/store";

export const POST = (request: Request) =>
  answer(async () => {
    const quote = await createQuote(getStore(), await readBody(request, newQuoteSchema));
    return { key: quote.key };
  });
