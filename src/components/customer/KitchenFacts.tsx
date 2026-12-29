import { DOORS, EXTRAS, FINISHES, HARDWARE, LAYOUTS, type Kitchen } from "@/lib/kitchen";
import { feet } from "@/lib/layout";

/** The choices of one kitchen in one line. The sizes stand on the drawing above it. */
export function KitchenFacts({ kitchen }: { kitchen: Kitchen }) {
  const facts = [
    LAYOUTS[kitchen.layout].name,
    kitchen.island ? `${feet(kitchen.island)} island` : "",
    `${DOORS[kitchen.door].name} doors in ${FINISHES[kitchen.finish].name}`,
    HARDWARE[kitchen.hardware].name,
    ...kitchen.extras.map((extra) => EXTRAS[extra].name),
  ];
  const [first, ...rest] = facts.filter(Boolean);
  return <p className="quote-facts">{[first, ...rest.map((fact) => fact.toLowerCase())].join(", ")}</p>;
}
