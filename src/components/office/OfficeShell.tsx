"use client";

import { PanelsTopLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import styles from "./OfficeShell.module.css";

/** `icon` is a rendered element, so the server layout can pass the menu in. */
export type NavLink = { href: string; label: string; shortLabel?: string; icon: ReactNode; count?: number };
export type NavGroup = { title: string; links: NavLink[] };

type ShellProps = { groups: NavGroup[]; person: ReactNode; children: ReactNode };

const HOME = "/admin";

export function OfficeShell({ groups, person, children }: ShellProps) {
  const path = usePathname();
  const isHome = path === HOME;
  const isCurrent = (href: string) => (href === HOME ? isHome : path.startsWith(href));
  const tabs = groups.flatMap((group) => group.links).filter((link) => link.href.startsWith(HOME));
  const brand = <Link href={HOME} className={styles.brand}><span><PanelsTopLeft /></span><b>Tallowmere</b></Link>;

  return (
    <div className={`office ${styles.shell}`}>
      <aside className={styles.side}>
        {brand}
        <nav aria-label="Office">
          {groups.map(({ title, links }) => (
            <section key={title} aria-label={title}>
              {links.map(({ href, label, shortLabel, icon, count }) => (
                <Link key={href} href={href} aria-current={isCurrent(href) ? "page" : undefined}>
                  <span>{icon}{count ? <b>{count}</b> : null}</span>{shortLabel ?? label}
                </Link>
              ))}
            </section>
          ))}
        </nav>
        {person}
      </aside>

      <header className={styles.phoneBar}>{brand}{person}</header>
      {/* The home runs to the edges of the window; the other pages sit in a column. */}
      <main className={isHome ? styles.main : `${styles.main} ${styles.column}`}>{children}</main>

      <nav className={styles.tabs} aria-label="Office, phone">
        {tabs.map(({ href, label, shortLabel, icon }) => (
          <Link key={href} href={href} aria-current={isCurrent(href) ? "page" : undefined}>{icon}{shortLabel ?? label}</Link>
        ))}
      </nav>
    </div>
  );
}
