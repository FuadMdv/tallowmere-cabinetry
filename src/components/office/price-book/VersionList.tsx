import { dayMonth } from "@/lib/clock";
import type { Kitchen } from "@/lib/kitchen";
import { money, priceKitchen } from "@/lib/price";
import type { PriceBook } from "@/lib/price-books";
import styles from "./VersionList.module.css";

type VersionsProps = { books: PriceBook[]; used: Record<string, number>; kitchen: Kitchen; chosen: string; onChoose: (version: string) => void };

/** Every version with what the same kitchen costs in it. */
export function VersionList({ books, used, kitchen, chosen, onChoose }: VersionsProps) {
  return (
    <div className={styles.versions} role="group" aria-label="Versions of the price book">
      {books.toReversed().map(({ version, startsOn, note, prices }) => (
        <button key={version} aria-pressed={version === chosen} title={note} onClick={() => onChoose(version)}>
          <span>{version}, from {dayMonth(startsOn)}</span>
          <strong>{money(priceKitchen(kitchen, prices).total)}</strong>
          <small>{used[version]} quotes</small>
        </button>
      ))}
    </div>
  );
}
