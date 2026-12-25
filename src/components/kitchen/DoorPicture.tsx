import { useId } from "react";
import { FINISHES, type Door, type Finish } from "@/lib/kitchen";

const WIDTH = 18;
const HEIGHT = 30;
/** Width of the wooden frame around the panel, in inches. */
const RAIL = 2.6;
/** An inset door sits inside the frame of the cabinet, with a thin even gap. */
const CABINET_FRAME = 1.5;
const GAP = 0.12;

/** One door in light and shadow, as large as its frame. The drawings of whole kitchens use the flat `DoorFront`. */
export function DoorPicture({ door, finish }: { door: Door; finish: Finish }) {
  const id = useId();
  const { tone, edge, kind } = FINISHES[finish];
  const isInset = door === "inset";
  const at = isInset ? CABINET_FRAME : 0;
  const size = { width: WIDTH - at * 2, height: HEIGHT - at * 2 };
  const panel = { x: at + RAIL, y: at + RAIL, width: size.width - RAIL * 2, height: size.height - RAIL * 2 };
  const right = panel.x + panel.width;
  const bottom = panel.y + panel.height;
  const steps = (from: number, to: number, step: number) => Array.from({ length: Math.floor((to - from) / step) }, (_, i) => from + (i + 1) * step);

  return (
    <svg className="door-picture" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`Door: ${door}`}>
      <defs>
        <linearGradient id={`${id}light`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={`${id}down`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopOpacity="0.32" /><stop offset="1" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}across`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopOpacity="0.24" /><stop offset="1" stopOpacity="0" /></linearGradient>
      </defs>

      <rect width={WIDTH} height={HEIGHT} rx={0.12} fill={tone} />
      {isInset && <rect x={at - GAP} y={at - GAP} width={size.width + GAP * 2} height={size.height + GAP * 2} fill={edge} />}
      <rect x={at} y={at} {...size} fill={tone} />
      {kind !== "painted" && steps(at, at + size.width, 0.45).map((x, i) => <line key={x} x1={x} x2={x} y1={at} y2={at + size.height} stroke={edge} strokeWidth={i % 3 ? 0.03 : 0.07} strokeOpacity={0.35} />)}

      {door !== "slab" && (
        <>
          {/* The upright parts of the frame run from top to bottom; the cross parts sit between them. */}
          {[panel.y, bottom].map((y) => [at, right].map((x) => <line key={`${x}${y}`} x1={x === at ? panel.x : right} x2={x === at ? panel.x : right} y1={y === panel.y ? at : y} y2={y === panel.y ? y : at + size.height} stroke={edge} strokeWidth={0.05} strokeOpacity={0.6} />))}
          <rect {...panel} fill="#000" fillOpacity={0.07} />
          {door === "beadboard" && steps(panel.x, right, 1.6).map((x) => (
            <g key={x}>
              <rect x={x - 0.08} y={panel.y} width={0.14} height={panel.height} fill="#000" fillOpacity={0.3} />
              <rect x={x + 0.06} y={panel.y} width={0.07} height={panel.height} fill="#fff" fillOpacity={0.2} />
            </g>
          ))}
          <rect x={panel.x} y={panel.y} width={panel.width} height={0.9} fill={`url(#${id}down)`} />
          <rect x={panel.x} y={panel.y} width={0.7} height={panel.height} fill={`url(#${id}across)`} />
          <path d={`M${panel.x} ${bottom}H${right}V${panel.y}`} fill="none" stroke="#fff" strokeOpacity={0.28} strokeWidth={0.09} />
        </>
      )}
      <rect width={WIDTH} height={HEIGHT} rx={0.12} fill={`url(#${id}light)`} />
      <rect x={at + size.width - RAIL / 2 - 0.05} y={HEIGHT - at - 8.8} width={0.42} height={6} rx={0.12} fillOpacity={0.3} />
      <rect x={at + size.width - RAIL / 2 - 0.2} y={HEIGHT - at - 9} width={0.4} height={6} rx={0.12} fill="#d5dade" />
    </svg>
  );
}
