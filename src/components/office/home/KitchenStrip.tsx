import { Elevation } from "@/components/kitchen/Elevation";
import type { WaitingQuote } from "@/lib/home";
import { planKitchen } from "@/lib/layout";
import { money } from "@/lib/price";
import styles from "./KitchenStrip.module.css";

type StripProps = { quotes: WaitingQuote[]; chosenId: string; onChoose: (id: string) => void };

export function KitchenStrip({ quotes, chosenId, onChoose }: StripProps) {
  return (
    <ul className={styles.strip}>
      {quotes.map(({ id, name, kitchen, value, step }) => (
        <li key={id}>
          <button aria-pressed={id === chosenId} onClick={() => onChoose(id)}>
            <div className={styles.front}><Elevation bare height={58} plan={planKitchen(kitchen)} look={kitchen} /></div>
            <span><b>{name}</b> {money(value)}</span>
            <small>{step}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}
