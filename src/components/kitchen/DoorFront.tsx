import type { Door, Finish, Hardware } from "@/lib/kitchen";
import { FINISHES } from "@/lib/kitchen";

type FrontProps = { x: number; y: number; width: number; height: number; door: Door; finish: Finish; isPlain?: boolean };

const RAIL = 2.6;

/** One door or drawer front, in inches. The elevation, the choices and the styles page all draw this. A plain one is for tiny drawings. */
export function DoorFront({ x, y, width, height, door, finish, isPlain }: FrontProps) {
  const { tone, edge, kind } = FINISHES[finish];
  if (isPlain) return <rect x={x} y={y} width={width} height={height} fill={tone} stroke={edge} />;
  // Low drawer fronts get a thinner frame, as they do in the shop.
  const rail = Math.min(RAIL, height / 4);
  const inner = { x: x + rail, y: y + rail, width: width - rail * 2, height: height - rail * 2 };
  const grain = kind === "painted" ? [] : lines(x + 1.1, x + width - 0.6, 1.7);
  const beads = door === "beadboard" ? lines(inner.x + 1.5, inner.x + inner.width - 0.7, 1.5) : [];
  return (
    <g stroke={edge} fill="none">
      <rect x={x} y={y} width={width} height={height} fill={tone} />
      {grain.map((at) => <line key={at} x1={at} x2={at} y1={y} y2={y + height} strokeOpacity={0.22} />)}
      {door !== "slab" && <rect {...inner} />}
      {beads.map((at) => <line key={at} x1={at} x2={at} y1={inner.y} y2={inner.y + inner.height} strokeOpacity={0.6} />)}
    </g>
  );
}

function lines(from: number, to: number, step: number): number[] {
  return Array.from({ length: Math.max(0, Math.floor((to - from) / step) + 1) }, (_, i) => from + i * step);
}

type HandleProps = { hardware: Hardware; x: number; y: number; vertical?: boolean };

/** The handle, centered on a point. Push to open has none. */
export function Handle({ hardware, x, y, vertical }: HandleProps) {
  if (hardware === "knob") return <circle className="handle" cx={x} cy={y} r={0.75} />;
  if (hardware === "cup") return <path className="handle" d={`M${x - 1.8} ${y + 0.8}a1.8 1.6 0 0 1 3.6 0z`} />;
  if (hardware === "bar") {
    return vertical ? <rect className="handle" x={x - 0.3} y={y - 3} width={0.6} height={6} /> : <rect className="handle" x={x - 3} y={y - 0.3} width={6} height={0.6} />;
  }
  return null;
}
