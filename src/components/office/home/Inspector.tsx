import { RotateCcw } from "lucide-react";
import { DOORS, EXTRAS, FINISHES, type Extra, type Finish, type Kitchen } from "@/lib/kitchen";
import { money } from "@/lib/price";
import styles from "./Inspector.module.css";

type InspectorProps = {
  kitchen: Kitchen;
  price: string;
  change: number;
  isTrial: boolean;
  onChange: (choice: Partial<Kitchen>) => void;
  onReset: () => void;
};

/** "Cup pulls" is too long for a button; the row already says what it is about. */
const HANDLES: Record<Kitchen["hardware"], string> = { knob: "Knobs", cup: "Cups", bar: "Bars", push: "None" };
const DOOR_NAMES = Object.fromEntries(Object.entries(DOORS).map(([id, { name }]) => [id, name === "Beadboard" ? "Bead" : name])) as Record<Kitchen["door"], string>;

/** What the kitchen is made of. Every choice redraws it and moves the price. */
export function Inspector({ kitchen, price, change, isTrial, onChange, onReset }: InspectorProps) {
  const { door, finish, hardware, extras } = kitchen;
  const toggle = (extra: Extra) => onChange({ extras: extras.includes(extra) ? extras.filter((other) => other !== extra) : [...extras, extra] });
  return (
    <aside className={styles.panel} aria-label="Choices of this kitchen">
      <section>
        <h2>Finish <span>{FINISHES[finish].name}</span></h2>
        <div className={styles.finishes}>
          {(Object.keys(FINISHES) as Finish[]).map((id) => (
            <button key={id} aria-label={FINISHES[id].name} title={FINISHES[id].name} aria-pressed={id === finish} style={{ background: FINISHES[id].tone }} onClick={() => onChange({ finish: id })} />
          ))}
        </div>
      </section>
      <Options title="Doors" options={DOOR_NAMES} chosen={door} onChoose={(id) => onChange({ door: id })} />
      <Options title="Handles" options={HANDLES} chosen={hardware} onChoose={(id) => onChange({ hardware: id })} />
      <section>
        <h2>Extras</h2>
        {(Object.keys(EXTRAS) as Extra[]).map((id) => (
          <button key={id} className={styles.extra} role="switch" aria-checked={extras.includes(id)} onClick={() => toggle(id)}>{EXTRAS[id].name}<i /></button>
        ))}
      </section>
      <footer>
        <p>{isTrial ? "Trial price, not saved" : "Price"}</p>
        <strong>{price}</strong>
        <div>
          {isTrial && <><span>{change === 0 ? "Same price" : `${change > 0 ? "+" : ""}${money(change)}`}</span><button onClick={onReset}><RotateCcw /> Put back</button></>}
        </div>
      </footer>
    </aside>
  );
}

type OptionsProps<Id extends string> = { title: string; options: Record<Id, string>; chosen: Id; onChoose: (id: Id) => void };

function Options<Id extends string>({ title, options, chosen, onChoose }: OptionsProps<Id>) {
  return (
    <section>
      <h2>{title}</h2>
      <div className={styles.options} role="group" aria-label={title}>
        {(Object.keys(options) as Id[]).map((id) => <button key={id} aria-pressed={id === chosen} onClick={() => onChoose(id)}>{options[id]}</button>)}
      </div>
    </section>
  );
}
