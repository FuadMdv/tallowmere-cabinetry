import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TestCheckout } from "@/components/customer/TestCheckout";
import { clockTime, shortDate } from "@/lib/clock";
import { hasTestPage } from "@/lib/payments";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Test checkout", robots: { index: false } };

export default async function TestCheckoutPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const quote = await getStore().quoteByKey(key);
  if (!quote || !hasTestPage()) notFound();
  if (quote.status !== "new" || !quote.visit) redirect(`/quote/${key}`);
  return <TestCheckout quoteKey={key} quoteId={quote.id} visit={`${shortDate(quote.visit.date)}, ${clockTime(quote.visit.time)}`} />;
}
