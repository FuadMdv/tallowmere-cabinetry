import { answer, currentPerson, readBody } from "@/lib/http";
import { newBookSchema } from "@/lib/price-books";
import { publishBook } from "@/lib/shop";
import { getStore } from "@/lib/store";

export const POST = (request: Request) =>
  answer(async () => {
    const book = await publishBook(getStore(), await currentPerson(), await readBody(request, newBookSchema));
    return { version: book.version };
  });
