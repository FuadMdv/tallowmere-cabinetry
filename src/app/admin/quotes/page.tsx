import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { QuotesDesk } from "@/components/office/quotes/QuotesDesk";
import { currentPerson } from "@/lib/http";
import { can } from "@/lib/people";
import { quoteYear } from "@/lib/quote-weeks";
import { getStore } from "@/lib/store";
import { quoteRow } from "@/lib/views";

export const metadata: Metadata = { title: "Quotes" };

export default async function QuotesPage() {
  if (!can(await currentPerson(), "see-prices")) redirect("/admin/visits");
  const quotes = await getStore().quotes();
  // Closed quotes go newest first; the open ones have no closing day and keep their order.
  const rows = quotes.map(quoteRow).toSorted((a, b) => (b.closedOn ?? "").localeCompare(a.closedOn ?? ""));
  return <QuotesDesk rows={rows} year={quoteYear(quotes)} />;
}
