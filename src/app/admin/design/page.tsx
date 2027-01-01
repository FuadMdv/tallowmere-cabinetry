import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KitchenDesk } from "@/components/office/design/KitchenDesk";
import { today } from "@/lib/clock";
import { currentPerson } from "@/lib/http";
import { DEFAULT_KITCHEN } from "@/lib/kitchen";
import { can } from "@/lib/people";
import { bookOn } from "@/lib/price-books";
import { getStore } from "@/lib/store";
import "./design.css";

export const metadata: Metadata = { title: "New kitchen" };

export default async function DesignPage() {
  if (!can(await currentPerson(), "make-quote")) redirect("/admin/visits");
  const { prices } = bookOn(await getStore().books(), today());
  return <KitchenDesk start={DEFAULT_KITCHEN} prices={prices} />;
}
