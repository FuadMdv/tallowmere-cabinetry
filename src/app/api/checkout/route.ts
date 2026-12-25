import { z } from "zod";
import { answer, readBody } from "@/lib/http";
import { startCheckout } from "@/lib/shop";
import { getStore } from "@/lib/store";
import { slotSchema } from "@/lib/visits";

const schema = z.object({ key: z.string().min(1).max(80), slot: slotSchema });

export const POST = (request: Request) =>
  answer(async () => {
    const { key, slot } = await readBody(request, schema);
    const origin = process.env.SITE_URL ?? new URL(request.url).origin;
    return { url: await startCheckout(getStore(), key, slot, origin) };
  });
