import { FINISHES, type Finish } from "@/lib/kitchen";

/** The eight finishes as samples; the name of the chosen one stands beside them. */
export function FinishRow({ chosen, onChoose }: { chosen: Finish; onChoose: (finish: Finish) => void }) {
  return (
    <div className="finish-row" role="group" aria-label="Finish">
      <span>{FINISHES[chosen].name}</span>
      {(Object.keys(FINISHES) as Finish[]).map((key) => (
        <button key={key} aria-label={FINISHES[key].name} title={FINISHES[key].name} aria-pressed={key === chosen} style={{ background: FINISHES[key].tone }} onClick={() => onChoose(key)} />
      ))}
    </div>
  );
}
