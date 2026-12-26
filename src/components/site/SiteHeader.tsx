"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/configurator", label: "Design a kitchen" },
  { href: "/styles", label: "Styles" },
  { href: "/process", label: "Process" },
];

export function SiteHeader() {
  const path = usePathname();
  return (
    <header className="site-header">
      <Link href="/site" className="wordmark">Tallowmere Cabinetry</Link>
      <nav>
        {LINKS.map(({ href, label }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
        ))}
        <Link href="/admin" className="office-link">Shop office</Link>
      </nav>
    </header>
  );
}
