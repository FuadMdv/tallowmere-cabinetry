import type { Metadata } from "next";
import { Configurator } from "@/components/configurator/Configurator";
import { TODAY } from "@/lib/clock";
import { DEFAULT_KITCHEN, kitchenFromQuery, type Query } from "@/lib/kitchen";
import { fitToRoom } from "@/lib/layout";
import { bookOn } from "@/lib/price-books";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Design a kitchen" };

export default async function ConfiguratorPage({ searchParams }: { searchParams: Promise<Query> }) {
  const { prices } = bookOn(await getStore().books(), TODAY);
  const kitchen = fitToRoom(kitchenFromQuery(await searchParams) ?? DEFAULT_KITCHEN);
  return <Configurator start={kitchen} prices={prices} />;
}
