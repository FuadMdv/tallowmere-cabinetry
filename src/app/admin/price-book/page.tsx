import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PriceBookDesk } from "@/components/office/price-book/PriceBookDesk";
import { currentPerson } from "@/lib/http";
import { can } from "@/lib/people";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Price book" };

export default async function PriceBookPage() {
  const person = await currentPerson();
  if (!can(person, "see-prices")) redirect("/admin/visits");
  const store = getStore();
  const [books, quotes] = [await store.books(), await store.quotes()];
  const used = Object.fromEntries(books.map(({ version }) => [version, quotes.filter((quote) => quote.bookVersion === version).length]));
  // A new version changes the starting state, so the screen starts again with it.
  return <PriceBookDesk key={books.length} books={books} used={used} canEdit={can(person, "edit-price-book")} />;
}
