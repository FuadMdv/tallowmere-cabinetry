import { z } from "zod";
import { answer, readBody } from "@/lib/http";
import { payOnTestPage } from "@/lib/shop";
import { getStore } from "@/lib/store";

/** Stands in for Stripe when there are no keys. It is off as soon as a key is set. */
export const POST = (request: Request) =>
  answer(async () => {
    const { key } = await readBody(request, z.object({ key: z.string().min(1).max(80) }));
    return { result: await payOnTestPage(getStore(), key) };
  });
