import { answer } from "@/lib/http";
import { readWebhook } from "@/lib/payments";
import { settlePayment } from "@/lib/shop";
import { getStore } from "@/lib/store";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return Response.json({ error: "Not signed" }, { status: 400 });

  // The signature covers the exact bytes, so the body is read as text and not parsed first.
  const body = await request.text();
  let payment;
  try {
    payment = readWebhook(body, signature, secret);
  } catch {
    return Response.json({ error: "Wrong signature" }, { status: 400 });
  }
  return answer(async () => ({ result: payment ? await settlePayment(getStore(), payment) : "ignored" }));
}
