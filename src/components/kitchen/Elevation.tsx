"use client";

import { FINISHES, type Kitchen } from "@/lib/kitchen";
import { BASE_DEPTH, feet, WALL_DEPTH, type Box, type BoxKind, type Piece, type Plan, type Run, type RunId } from "@/lib/layout";
import { Dimension } from "./Dimension";
import { DoorFront, Handle } from "./DoorFront";
import { useWidth } from "./useWidth";

type Look = Pick<Kitchen, "door" | "finish" | "hardware" | "extras">;

type ElevationProps = {
  plan: Plan;
  look: Look;
  height: number;
  /** Small and without dimensions, for lists. `scale` keeps several kitchens in proportion to each other. */
  bare?: boolean;
  scale?: number;
  /** Only one wall, for narrow screens. */
  only?: RunId;
  picked?: string | null;
  onPick?: (swapId: string) => void;
  /** Parts to point at, such as the ones a price line is about. */
  lit?: BoxKind[];
  /** Text written on a cabinet, such as its price. */
  noteFor?: (box: Box) => string;
};

export const RUN_NAMES: Record<RunId, string> = { back: "Back wall", left: "Left wall", right: "Right wall", front: "Facing wall" };

// Heights in inches from the floor. The drawing counts down from the top of the cabinets.
const TOP = 88;
const WALL_TOP = 84;
const WALL_BOTTOM = 54;
const FRIDGE_TOP = 71;
const COUNTER = 36;
const BOX_TOP = 34.5;
const TOE = 4.5;
/** Space between two walls when the room is folded open. */
const FOLD = 5;
const GAP = 0.4;
/** Width of one letter of a note, in pixels. A note wider than its cabinet is left out. */
const NOTE_LETTER = 7;
const y = (fromFloor: number) => TOP - fromFloor;

const isCorner = (piece: Piece) => piece.type === "box" && piece.kind.startsWith("corner");
/** From inside the room the left and the facing wall read the other way round. */
const isMirrored = (run: Run) => run.id === "left" || run.id === "front";
const drawnAt = (run: Run, piece: { at: number; width: number }) => (isMirrored(run) ? run.length - piece.at - piece.width : piece.at);

/** How long the kitchen is when all its walls stand side by side, in inches. */
export const frontLength = ({ runs }: Pick<Plan, "runs">) => runs.reduce((sum, run) => sum + run.length, 0) + FOLD * Math.max(0, runs.length - 1);

/** The whole kitchen folded open: left, back and right wall side by side, as you see them from inside the room. */
export function Elevation({ plan, look, height, bare, scale: fixedScale, only, picked, onPick, lit = [], noteFor }: ElevationProps) {
  const [box, width] = useWidth<HTMLDivElement>(bare ? 240 : 960);
  const order: RunId[] = ["left", "back", "front", "right"];
  const runs = order.flatMap((id) => plan.runs.filter((run) => run.id === id && (!only || only === id)));

  const length = frontLength({ runs });
  const margin = bare ? { side: 0, bottom: 1 } : { side: 36, bottom: 30 };
  const scale = fixedScale ?? Math.max(0.1, Math.min((width - margin.side * 2) / Math.max(length, 1), (height - margin.bottom) / TOP));
  const start = bare ? 0 : (width - length * scale) / 2;
  const floor = TOP * scale;
  // A long kitchen is limited by the width; then the drawing gives the spare height back to the page.
  const drawnHeight = fixedScale ? height : Math.min(height, floor + margin.bottom);
  const starts = runs.map((_, i) => start + runs.slice(0, i).reduce((sum, run) => sum + run.length + FOLD, 0) * scale);

  return (
    <div ref={box} className="elevation" data-bare={bare || undefined}>
      <svg height={drawnHeight} role="img" aria-label={`Front view: ${runs.map((run) => `${RUN_NAMES[run.id].toLowerCase()} ${feet(run.length)}`).join(", ")}`}>
        {runs.map((run, i) => (
          <g key={run.id}>
            <g transform={`translate(${starts[i]} 0) scale(${scale})`}>
              <WallFront run={run} look={look} isPlain={bare} lit={lit} picked={picked} onPick={onPick} />
            </g>
            {noteFor &&
              [...run.base, ...run.wall].map((piece) => {
                if (piece.type !== "box" || isCorner(piece)) return null;
                const note = noteFor(piece);
                if (note.length * NOTE_LETTER > piece.width * scale) return null;
                const middle = piece.kind === "wall" ? (piece.use ? (FRIDGE_TOP + WALL_TOP) / 2 : (WALL_BOTTOM + WALL_TOP) / 2) : (TOE + BOX_TOP) / 2;
                return (
                  <text key={`${piece.kind}${piece.at}`} className="cabinet-note" x={starts[i] + (drawnAt(run, piece) + piece.width / 2) * scale} y={y(middle) * scale} dy="0.35em" textAnchor="middle">
                    {note}
                  </text>
                );
              })}
            {!bare && <Dimension strong from={[starts[i], floor + 16]} to={[starts[i] + run.length * scale, floor + 16]} text={`${RUN_NAMES[run.id]} ${feet(run.length)}`} short={feet(run.length)} />}
          </g>
        ))}
        {!bare && (
          <>
            {[[0, COUNTER], [COUNTER, WALL_BOTTOM], [WALL_BOTTOM, WALL_TOP]].map(([low, high]) => (
              <Dimension key={low} from={[start - 18, y(high) * scale]} to={[start - 18, y(low) * scale]} text={`${high - low}″`} />
            ))}
          </>
        )}
      </svg>
    </div>
  );
}

type WallFrontProps = { run: Run; look: Look; isPlain?: boolean; lit: BoxKind[]; picked?: string | null; onPick?: (swapId: string) => void };

/** One wall in inches: base cabinets, counter, wall cabinets, appliances. */
function WallFront({ run, look, isPlain, lit, picked, onPick }: WallFrontProps) {
  const { door, finish, hardware } = look;
  const { tone, edge } = FINISHES[finish];
  const hasCrown = look.extras.includes("crown");
  const x = (piece: { at: number; width: number }) => drawnAt(run, piece);

  const front = (at: number, fromFloor: number, width: number, height: number) => (
    <DoorFront x={at + GAP} y={y(fromFloor + height) + GAP} width={width - GAP * 2} height={height - GAP * 2} door={door} finish={finish} isPlain={isPlain} />
  );
  const handle = (at: number, fromFloor: number, vertical?: boolean) => !isPlain && <Handle hardware={hardware} vertical={vertical} x={at} y={y(fromFloor)} />;

  /** Doors side by side, with the handles where the doors meet. */
  const doors = (box: Box, bottom: number, top: number, handleAt: number) => {
    const width = box.width / box.doors;
    return Array.from({ length: box.doors }, (_, i) => {
      const at = x(box) + i * width;
      const isRightDoor = box.doors === 2 && i === 1;
      return (
        <g key={i}>
          {front(at, bottom, width, top - bottom)}
          {handle(isRightDoor ? at + 1.8 : at + width - 1.8, handleAt, true)}
        </g>
      );
    });
  };

  const drawers = (box: Box, heights: number[]) => {
    let bottom = BOX_TOP;
    return heights.map((height, i) => {
      bottom -= height;
      return (
        <g key={i}>
          {front(x(box), bottom, box.width, height)}
          {handle(x(box) + box.width / 2, bottom + height / 2)}
        </g>
      );
    });
  };

  const shelves = (box: Box) => (
    <g stroke={edge}>
      <rect x={x(box) + GAP} y={y(WALL_TOP)} width={box.width - GAP * 2} height={WALL_TOP - WALL_BOTTOM} fill="var(--paper)" />
      {[WALL_BOTTOM, 64, 74, WALL_TOP - 1].map((shelf) => (
        <rect key={shelf} x={x(box) + GAP} y={y(shelf + 1)} width={box.width - GAP * 2} height={1} fill={tone} />
      ))}
    </g>
  );

  const drawBase = (piece: Piece) => {
    if (piece.type === "filler") return <rect x={x(piece)} y={y(BOX_TOP)} width={piece.width} height={BOX_TOP - TOE} fill={tone} stroke={edge} />;
    if (piece.type === "appliance") return <ApplianceFront kind={piece.kind} at={x(piece)} width={piece.width} />;
    // Two rows of doors, one above the other.
    if (piece.kind === "tall") return <>{doors(piece, TOE, 50, 44)}{doors(piece, 50, WALL_TOP, 56)}</>;
    if (piece.drawers === 3) return drawers(piece, [7, 11, 12]);
    if (piece.drawers === 1) return <>{drawers(piece, [7])}{doors(piece, TOE, BOX_TOP - 7, BOX_TOP - 12)}</>;
    return doors(piece, TOE, BOX_TOP, BOX_TOP - 6);
  };

  /** A corner unit shows one narrow door; the rest stands behind the cabinets of the next wall. */
  const corner = (atStart: boolean, hidden: number, size: number, bottom: number, top: number) => {
    const place = (from: number, width: number) => x({ at: atStart ? from : run.length - from - width, width });
    return (
      <g>
        <rect x={place(0, hidden)} y={y(top)} width={hidden} height={top - bottom} fill={tone} stroke={edge} opacity={0.55} />
        {front(place(hidden, size - hidden), bottom, size - hidden, top - bottom)}
      </g>
    );
  };

  const isSide = run.id === "left" || run.id === "right";
  // Side walls start with the corner unit that belongs to the back wall.
  const cornerAtStart = isSide || run.base.some((piece) => isCorner(piece) && piece.at === 0);
  const cornerAtEnd = run.base.some((piece) => isCorner(piece) && piece.at > 0);
  const corners = [...(cornerAtStart ? [true] : []), ...(cornerAtEnd ? [false] : [])];

  const base = run.base.filter((piece) => !isCorner(piece));
  const wall = run.wall.filter((piece): piece is Box => piece.type === "box" && !isCorner(piece));
  const isUnderCounter = (piece: Piece) =>
    piece.type === "filler" || (piece.type === "appliance" ? piece.kind === "dishwasher" : piece.kind !== "tall");
  const counters = [
    ...base.filter(isUnderCounter),
    ...corners.map((atStart) => ({ at: atStart ? 0 : run.length - 36, width: 36 })),
  ];
  const crowns = [...wall, ...corners.map((atStart) => ({ at: atStart ? 0 : run.length - 24, width: 24 }))];
  const sink = run.base.find((piece) => piece.type === "box" && piece.use === "sink");

  /** An invisible sheet over a cabinet takes the click and shows the choice. */
  const target = (box: Box, bottom: number, top: number) =>
    onPick && box.swapId ? (
      <rect
        key={box.swapId}
        className="pick-area"
        x={x(box)}
        y={y(top)}
        width={box.width}
        height={top - bottom}
        data-picked={picked === box.swapId || undefined}
        onClick={() => onPick(box.swapId!)}
      >
        <title>{boxTitle(box)}</title>
      </rect>
    ) : null;

  const litArea = (box: Box) => {
    if (!lit.includes(box.kind)) return null;
    const isOnWall = box.kind === "wall";
    const bottom = isOnWall ? (box.use ? FRIDGE_TOP : WALL_BOTTOM) : TOE;
    const top = isOnWall || box.kind === "tall" ? WALL_TOP : BOX_TOP;
    return <rect key={`lit-${box.kind}-${box.at}`} className="lit" x={x(box)} y={y(top)} width={box.width} height={top - bottom} />;
  };

  return (
    <>
      {sink && (
        <g className="elevation-window">
          <rect x={x(sink) + 3} y={y(80)} width={sink.width - 6} height={36} />
          <line x1={x(sink) + sink.width / 2} x2={x(sink) + sink.width / 2} y1={y(80)} y2={y(44)} />
        </g>
      )}
      {base.length > 0 && <rect className="toe-kick" x={0} y={y(TOE)} width={run.length} height={TOE} />}
      {base.map((piece) => <g key={piece.at}>{drawBase(piece)}</g>)}
      {wall.map((box) => <g key={box.at}>{box.doors ? doors(box, box.use ? FRIDGE_TOP : WALL_BOTTOM, WALL_TOP, (box.use ? FRIDGE_TOP : WALL_BOTTOM) + 5) : shelves(box)}</g>)}
      {corners.map((atStart) => (
        <g key={String(atStart)}>
          {corner(atStart, BASE_DEPTH, 36, TOE, BOX_TOP)}
          {corner(atStart, WALL_DEPTH, 24, WALL_BOTTOM, WALL_TOP)}
        </g>
      ))}
      {counters.map((piece) => <rect key={piece.at} className="elevation-counter" x={x(piece)} y={y(COUNTER)} width={piece.width} height={COUNTER - BOX_TOP} />)}
      {hasCrown && crowns.map((piece) => <rect key={piece.at} x={x(piece)} y={y(WALL_TOP + 3)} width={piece.width} height={3} fill={tone} stroke={edge} />)}
      <line className="elevation-floor" x1={0} x2={run.length} y1={y(0)} y2={y(0)} />
      {base.map((piece) => piece.type === "box" && litArea(piece))}
      {wall.map(litArea)}
      {lit.includes("corner-base") &&
        corners.map((atStart) => (
          <g key={`lit-${atStart}`} className="lit">
            <rect x={x({ at: atStart ? 0 : run.length - 36, width: 36 })} y={y(BOX_TOP)} width={36} height={BOX_TOP - TOE} />
            <rect x={x({ at: atStart ? 0 : run.length - 24, width: 24 })} y={y(WALL_TOP)} width={24} height={WALL_TOP - WALL_BOTTOM} />
          </g>
        ))}
      {base.map((piece) => piece.type === "box" && target(piece, TOE, BOX_TOP))}
      {wall.map((box) => target(box, WALL_BOTTOM, WALL_TOP))}
    </>
  );
}

export function boxTitle(box: Box): string {
  const front = box.drawers === 3 ? "three drawers" : box.doors === 0 ? "open shelves" : box.doors === 1 ? "one door" : "two doors";
  const name = { base: "Base cabinet", wall: "Wall cabinet", island: "Island cabinet", tall: "Tall pantry", "corner-base": "Corner unit", "corner-wall": "Corner unit" }[box.kind];
  return `${name}, ${box.width}″, ${front}`;
}

function ApplianceFront({ kind, at, width }: { kind: "range" | "fridge" | "dishwasher"; at: number; width: number }) {
  if (kind === "fridge") {
    return (
      <g className="elevation-appliance">
        <rect x={at + GAP} y={y(70)} width={width - GAP * 2} height={69} />
        <line x1={at + width / 2} x2={at + width / 2} y1={y(70)} y2={y(26)} />
        <line x1={at + GAP} x2={at + width - GAP} y1={y(26)} y2={y(26)} />
      </g>
    );
  }
  if (kind === "dishwasher") {
    return (
      <g className="elevation-appliance">
        <rect x={at + GAP} y={y(BOX_TOP)} width={width - GAP * 2} height={BOX_TOP - TOE} />
        <line x1={at + 3} x2={at + width - 3} y1={y(30)} y2={y(30)} />
      </g>
    );
  }
  const middle = at + width / 2;
  return (
    <g className="elevation-appliance">
      <rect x={at + GAP} y={y(COUNTER)} width={width - GAP * 2} height={COUNTER - 2} />
      <rect x={at + 4} y={y(26)} width={width - 8} height={14} />
      <line x1={at + 4} x2={at + width - 4} y1={y(29)} y2={y(29)} />
      {/* The hood above the range. */}
      <path d={`M${at} ${y(62)}H${at + width}V${y(65)}L${middle + 5} ${y(70)}V${y(WALL_TOP)}H${middle - 5}V${y(70)}L${at} ${y(65)}Z`} />
    </g>
  );
}
