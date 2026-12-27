import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SalesCard } from "@/components/office/sales/SalesCard";
import { PageHead } from "@/components/ui";
import { currentPerson } from "@/lib/http";
import { can } from "@/lib/people";
import { salesYear } from "@/lib/sales-months";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Sales" };

export default async function SalesPage() {
  if (!can(await currentPerson(), "see-prices")) redirect("/admin/visits");
  const store = getStore();
  const sales = salesYear(await store.quotes(), await store.earlierMonths());
  return (
    <>
      <PageHead title={`${sales.won.total}% of the money quoted became orders`} note="The last twelve full months" />
      <SalesCard sales={sales} />
    </>
  );
}
