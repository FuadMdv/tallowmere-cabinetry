import type { Metadata } from "next";
import { CalendarDays, ChartLine, FileText, House, Ruler, Tags } from "lucide-react";
import { OfficeShell, type NavGroup } from "@/components/office/OfficeShell";
import { PersonSwitch } from "@/components/office/PersonSwitch";
import { SignOut } from "@/components/sign-in/SignOut";
import { today } from "@/lib/clock";
import { currentPerson, isDemo } from "@/lib/http";
import { can } from "@/lib/people";
import { getStore } from "@/lib/store";
import { quoteRow, visitCards } from "@/lib/views";

export const metadata: Metadata = { title: { default: "Office", template: "%s | Tallowmere office" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const person = await currentPerson();
  const quotes = await getStore().quotes();
  const toDo = quotes.map(quoteRow).filter((row) => row.step.tone !== "quiet").length;
  const visitsToday = visitCards(quotes, person).filter((visit) => visit.date === today() && !visit.isMeasured).length;

  const seesPrices = can(person, "see-prices");
  const groups: NavGroup[] = [
    { title: "Work", links: [
      ...(seesPrices ? [
        { href: "/admin", label: "Home", icon: <House /> },
        { href: "/admin/quotes", label: "Quotes", icon: <FileText />, count: toDo },
        { href: "/admin/design", label: "New kitchen", shortLabel: "Design", icon: <Ruler /> },
      ] : []),
      { href: "/admin/visits", label: "Measure visits", shortLabel: "Visits", icon: <CalendarDays />, count: visitsToday },
    ] },
    ...(seesPrices ? [{ title: "Shop", links: [
      { href: "/admin/price-book", label: "Price book", shortLabel: "Prices", icon: <Tags /> },
      { href: "/admin/sales", label: "Sales", icon: <ChartLine /> },
    ] }] : []),
  ];
  return <OfficeShell groups={groups} person={isDemo() ? <PersonSwitch person={person} /> : <SignOut name={person.name} />}>{children}</OfficeShell>;
}
