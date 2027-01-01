import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { QuoteWorkbench } from "@/components/office/quote/QuoteWorkbench";
import { currentPerson } from "@/lib/http";
import { can } from "@/lib/people";
import { getStore } from "@/lib/store";
import { finalQuoteEmail, quoteDetail } from "@/lib/views";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).id };
}

export default async function QuotePage({ params }: Props) {
  const person = await currentPerson();
  if (!can(person, "see-prices")) redirect("/admin/visits");
  const store = getStore();
  const quote = await store.quoteById((await params).id);
  if (!quote) notFound();
  const detail = quoteDetail(quote, person, await store.costShares());
  return <QuoteWorkbench quote={detail} email={detail.actions.includes("mark-sent") ? finalQuoteEmail(detail, person.name) : null} />;
}
