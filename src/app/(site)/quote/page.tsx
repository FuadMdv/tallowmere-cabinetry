import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { QuoteRequest } from "@/components/site/QuoteRequest";
import { TODAY } from "@/lib/clock";
import { kitchenFromQuery, type Query } from "@/lib/kitchen";
import { planKitchen } from "@/lib/layout";
import { priceKitchen } from "@/lib/price";
import { bookOn } from "@/lib/price-books";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Your quote" };

export default async function QuotePage({ searchParams }: { searchParams: Promise<Query> }) {
  const kitchen = kitchenFromQuery(await searchParams);
  // Without a kitchen, or with one that cannot be built, there is nothing to quote yet.
  if (!kitchen || planKitchen(kitchen).problems.length) redirect("/configurator");
  const { low, high } = priceKitchen(kitchen, bookOn(await getStore().books(), TODAY).prices);
  return <QuoteRequest kitchen={kitchen} range={{ low, high }} />;
}
