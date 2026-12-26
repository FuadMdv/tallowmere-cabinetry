import { FinishPhoto } from "@/components/kitchen/FinishPhoto";
import type { WaitingQuote } from "@/lib/home";
import { money } from "@/lib/price";
import styles from "./KitchenStrip.module.css";

type StripProps = { quotes: WaitingQuote[]; chosenId: string; onChoose: (id: string) => void };

export function KitchenStrip({ quotes, chosenId, onChoose }: StripProps) {
  return (
    <ul className={styles.strip}>
      {quotes.map(({ id, name, look, value, step }) => (
        <li key={id}>
          <button aria-pressed={id === chosenId} onClick={() => onChoose(id)}>
            <FinishPhoto look={look} width={200} height={84} />
            <span><b>{name}</b> {money(value)}</span>
            <small>{step}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}
