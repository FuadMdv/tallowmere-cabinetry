import type { Metadata } from "next";
import { StylePicker } from "@/components/site/StylePicker";
import { TODAY } from "@/lib/clock";
import { DEFAULT_KITCHEN, DOORS, type Door } from "@/lib/kitchen";
import { bookOn } from "@/lib/price-books";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Door styles" };

const isDoor = (value: unknown): value is Door => typeof value === "string" && Object.hasOwn(DOORS, value);

export default async function StylesPage({ searchParams }: { searchParams: Promise<{ door?: string | string[] }> }) {
  const { prices } = bookOn(await getStore().books(), TODAY);
  const { door } = await searchParams;
  return <StylePicker prices={prices} start={isDoor(door) ? door : DEFAULT_KITCHEN.door} />;
}
