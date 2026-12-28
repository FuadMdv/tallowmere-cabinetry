import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SalesDesk } from "@/components/office/sales/SalesDesk";
import { currentPerson } from "@/lib/http";
import { can } from "@/lib/people";
import { salesYear } from "@/lib/sales-months";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Sales" };

export default async function SalesPage() {
  if (!can(await currentPerson(), "see-prices")) redirect("/admin/visits");
  const store = getStore();
  return <SalesDesk sales={salesYear(await store.quotes(), await store.earlierMonths())} />;
}
