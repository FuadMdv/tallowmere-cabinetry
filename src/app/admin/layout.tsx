import type { Metadata } from "next";
import { CalendarDays, ChartLine, FileText, Globe, House, Ruler, Tags } from "lucide-react";
import { OfficeShell, type NavGroup } from "@/components/office/OfficeShell";
import { PersonSwitch } from "@/components/office/PersonSwitch";
import { TODAY } from "@/lib/clock";
import { currentPerson } from "@/lib/http";
import { can } from "@/lib/people";
import { getStore } from "@/lib/store";
import { quoteRow, visitCards } from "@/lib/views";

export const metadata: Metadata = { title: { default: "Office", template: "%s | Tallowmere office" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const person = await currentPerson();
  const quotes = await getStore().quotes();
  const toDo = quotes.map(quoteRow).filter((row) => row.step.tone !== "quiet").length;
  const visitsToday = visitCards(quotes, person).filter((visit) => visit.date === TODAY && !visit.isMeasured).length;

  const seesPrices = can(person, "see-prices");
  const groups: NavGroup[] = [
    { title: "Work", links: [
      ...(seesPrices ? [
        { href: "/admin", label: "Home", icon: <House /> },
        { href: "/admin/quotes", label: "Quotes", icon: <FileText />, count: toDo },
      ] : []),
      { href: "/admin/visits", label: "Measure visits", shortLabel: "Visits", icon: <CalendarDays />, count: visitsToday },
    ] },
    { title: "Shop", links: [
      ...(seesPrices ? [{ href: "/admin/price-book", label: "Price book", shortLabel: "Prices", icon: <Tags /> }, { href: "/admin/sales", label: "Sales", icon: <ChartLine /> }] : []),
      { href: "/configurator", label: "Configurator", shortLabel: "Design", icon: <Ruler /> },
      { href: "/site", label: "Public site", shortLabel: "Site", icon: <Globe /> },
    ] },
  ];
  return <OfficeShell groups={groups} person={<PersonSwitch person={person} />}>{children}</OfficeShell>;
}
