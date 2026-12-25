"use client";

import { ChevronsUpDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { send } from "@/lib/api-client";
import { initialsOf, PEOPLE, type Person } from "@/lib/people";
import styles from "./PersonSwitch.module.css";

/** Sample staff. Switching shows what each role sees; the server checks the role on every request. */
export function PersonSwitch({ person }: { person: Person }) {
  const router = useRouter();
  const switchTo = async (id: string) => {
    const answer = await send("/api/admin/person", { id });
    if (!answer.ok) return;
    // The new person may not see this page, so everybody starts from the first screen of the office.
    router.push("/admin");
    router.refresh();
  };
  return (
    <div className={styles.person}>
      <span className={styles.initials} aria-hidden>{initialsOf(person.name)}</span>
      <span className={styles.name} aria-hidden><b>{person.name}</b><small>{person.title}</small></span>
      <ChevronsUpDown />
      {/* The real select lies over the tile, so the menu is the one of the system. */}
      <select aria-label="Sample staff" value={person.id} onChange={(e) => switchTo(e.target.value)}>
        {PEOPLE.map(({ id, name, title }) => <option key={id} value={id}>{name}, {title.toLowerCase()}</option>)}
      </select>
    </div>
  );
}
