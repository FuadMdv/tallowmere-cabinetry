import { fullDate } from "@/lib/clock";
import type { Kitchen } from "@/lib/kitchen";
import { money, priceKitchen } from "@/lib/price";
import type { PriceBook } from "@/lib/price-books";
import styles from "./VersionList.module.css";

type VersionsProps = { books: PriceBook[]; used: Record<string, number>; kitchen: Kitchen; chosen: string; onChoose: (version: string) => void };

/** Every version with what the same kitchen costs in it. */
export function VersionList({ books, used, kitchen, chosen, onChoose }: VersionsProps) {
  return (
    <details className={styles.versions}>
      <summary>All {books.length} versions</summary>
      {books.toReversed().map(({ version, startsOn, note, prices }) => (
        <button key={version} aria-pressed={version === chosen} onClick={() => onChoose(version)}>
          <span><b>{version}</b><small>From {fullDate(startsOn)}. {note}</small></span>
          <span>{used[version]} quotes</span>
          <b>{money(priceKitchen(kitchen, prices).total)}</b>
        </button>
      ))}
    </details>
  );
}
