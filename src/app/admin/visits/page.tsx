import type { Metadata } from "next";
import { VisitWeek } from "@/components/office/visits/VisitWeek";
import { currentPerson } from "@/lib/http";
import { getStore } from "@/lib/store";
import { visitCards } from "@/lib/views";

export const metadata: Metadata = { title: "Measure visits" };

export default async function VisitsPage() {
  return <VisitWeek visits={visitCards(await getStore().quotes(), await currentPerson())} />;
}
