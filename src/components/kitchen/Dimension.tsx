type DimensionProps = {
  /** Ends of the line in pixels. The line is horizontal or vertical. */
  from: [number, number];
  to: [number, number];
  text: string;
  /** Used only when the short text has room and the long one does not. */
  short?: string;
  strong?: boolean;
};

const LETTER = 7.4;
const TICK = 4;

/** A dimension line as on a shop drawing: ticks at both ends, the size in the middle. */
export function Dimension({ from: [x1, y1], to: [x2, y2], text, short, strong }: DimensionProps) {
  const vertical = x1 === x2;
  const length = Math.abs(vertical ? y2 - y1 : x2 - x1);
  // A label that does not fit is left out. It never runs into its neighbor.
  const label = [text, short].find((t) => t && t.length * LETTER + 8 <= length);
  const [x, y] = [(x1 + x2) / 2, (y1 + y2) / 2];
  const tick = (cx: number, cy: number) => <line x1={cx - TICK} y1={cy + TICK} x2={cx + TICK} y2={cy - TICK} />;
  return (
    <g className="dimension" data-strong={strong || undefined}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      {tick(x1, y1)}
      {tick(x2, y2)}
      {label && (
        <text x={x} y={y} dy="0.35em" textAnchor="middle" transform={vertical ? `rotate(-90 ${x} ${y})` : undefined}>
          {label}
        </text>
      )}
    </g>
  );
}
