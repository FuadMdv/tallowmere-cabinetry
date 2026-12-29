import { Minus, Plus } from "lucide-react";
import { feet } from "@/lib/layout";

type SizeFieldProps = { name: string; value: number; min: number; max: number; step?: number; onChange: (inches: number) => void };

/** Feet and inches, as on a tape measure. Typing may leave the limits for a moment; the buttons never do. */
export function SizeField({ name, value, min, max, step = 3, onChange }: SizeFieldProps) {
  const whole = Math.floor(value / 12);
  const digits = (text: string) => Number(text.replace(/\D/g, "").slice(0, 2));
  const move = (by: number) => onChange(Math.min(max, Math.max(min, value + by)));
  return (
    <fieldset className="size-field">
      <legend>{name}</legend>
      <button type="button" aria-label={`${name}: shorter`} disabled={value <= min} onClick={() => move(-step)}><Minus /></button>
      <label>
        <input inputMode="numeric" aria-label={`${name}, feet`} value={whole} onChange={(e) => onChange(digits(e.target.value) * 12 + (value % 12))} /> ft
      </label>
      <label>
        <input inputMode="numeric" aria-label={`${name}, inches`} value={value % 12} onChange={(e) => onChange(whole * 12 + Math.min(11, digits(e.target.value)))} /> in
      </label>
      <button type="button" aria-label={`${name}: longer`} disabled={value >= max} onClick={() => move(step)}><Plus /></button>
      <small>{feet(min)} to {feet(max)}</small>
    </fieldset>
  );
}
