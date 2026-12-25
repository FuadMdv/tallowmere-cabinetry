import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OfficeHome } from "@/components/office/home/OfficeHome";
import { homeView } from "@/lib/home";
import { currentPerson } from "@/lib/http";
import { can } from "@/lib/people";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Home" };

export default async function OfficePage() {
  const person = await currentPerson();
  // The home is about money, so the measurer starts from the visits.
  if (!can(person, "see-prices")) redirect("/admin/visits");
  const store = getStore();
  const view = homeView(await store.quotes(), await store.earlierMonths(), await store.books(), person);
  return <OfficeHome firstName={person.name.split(" ")[0]} view={view} />;
}
