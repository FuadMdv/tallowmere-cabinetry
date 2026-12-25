"use client";

import { Fragment } from "react";
import { BASE_DEPTH, COUNTER_DEPTH, feet, ISLAND_DEPTH, WALL_DEPTH, type Piece, type Plan, type Run, type RunId } from "@/lib/layout";
import { Dimension } from "./Dimension";
import { useWidth } from "./useWidth";

type KitchenPlanProps = {
  plan: Plan;
  height: number;
  /** Without dimensions the drawing is a small preview. */
  bare?: boolean;
  /** The cabinet the customer has clicked, by its `swapId`. */
  picked?: string | null;
  onPick?: (swapId: string) => void;
  /** Marks the island, which the front view does not show. */
  isIslandLit?: boolean;
};

type Rect = { x: number; y: number; width: number; height: number };

const WALL = 5;
const FRIDGE_DEPTH = 28;

/** Where a piece of a run stands in the room, in inches from the top left corner. */
function rectOf(run: Run["id"], at: number, width: number, depth: number, room: Plan["room"]): Rect {
  switch (run) {
    case "back": return { x: at, y: 0, width, height: depth };
    case "front": return { x: at, y: room.depth - depth, width, height: depth };
    case "left": return { x: 0, y: at, width: depth, height: width };
    case "right": return { x: room.width - depth, y: at, width: depth, height: width };
  }
}

export function KitchenPlan({ plan, height, bare, picked, onPick, isIslandLit }: KitchenPlanProps) {
  const [box, width] = useWidth<HTMLDivElement>(bare ? 320 : 800);
  const { room, runs, island } = plan;
  const run = (id: RunId) => runs.find((r) => r.id === id);

  // Margins hold two rows of dimensions on the walls that have cabinets.
  const wide = width > 520;
  const [near, far] = wide ? [24, 50] : [20, 42];
  const margin = bare
    ? { top: 8, right: 8, bottom: 8, left: 8 }
    : { top: far + 14, right: (run("right") ? far : near) + 14, bottom: run("front") ? far + 14 : 14, left: run("left") ? far + 14 : 14 };
  const fitsWidth = (width - margin.left - margin.right) / (room.width + WALL * 2);
  const fitsHeight = (height - margin.top - margin.bottom) / (room.depth + WALL * 2);
  const scale = Math.max(Math.min(fitsWidth, fitsHeight), 0.1);
  // When the width is the limit, the spare height goes back to the page.
  const drawnHeight = Math.min(height, margin.top + margin.bottom + (room.depth + WALL * 2) * scale);
  const drawn = { width: room.width * scale, height: room.depth * scale };
  const left = margin.left + (width - margin.left - margin.right - drawn.width) / 2;
  const top = margin.top + (drawnHeight - margin.top - margin.bottom - drawn.height) / 2;
  const px = (x: number) => left + x * scale;
  const py = (y: number) => top + y * scale;
  const wall = WALL * scale;

  const rect = (r: Rect) => ({ x: px(r.x), y: py(r.y), width: r.width * scale, height: r.height * scale });
  const center = (r: Rect) => ({ x: px(r.x + r.width / 2), y: py(r.y + r.height / 2) });
  const pick = (piece: Piece) =>
    piece.type === "box" && piece.swapId && onPick
      ? { onClick: () => onPick(piece.swapId!), "data-pickable": true, "data-picked": piece.swapId === picked || undefined }
      : {};

  const sink = run("back")?.base.find((piece) => piece.type === "box" && piece.use === "sink");

  /** Side walls start with the corner unit that belongs to the back wall. */
  const chain = (r: Run) => [...(r.id === "left" || r.id === "right" ? [{ at: 0, width: 36 }] : []), ...r.base];

  const drawPiece = (r: Run, piece: Piece) => {
    const isFridge = piece.type === "appliance" && piece.kind === "fridge";
    const place = rectOf(r.id, piece.at, piece.width, isFridge ? FRIDGE_DEPTH : BASE_DEPTH, room);
    if (piece.type === "box" && piece.kind === "corner-base") {
      const atStart = piece.at === 0;
      const x = (n: number) => px(atStart ? n : room.width - n);
      const points = [[0, 0], [36, 0], [36, 24], [24, 36], [0, 36]].map(([a, b]) => `${x(a)},${py(b)}`).join(" ");
      return <polygon className="cabinet" points={points} />;
    }
    if (piece.type === "filler") return <rect className="filler" {...rect(place)} />;
    const { x, y } = center(place);
    if (piece.type === "box") {
      return (
        <>
          <rect className="cabinet" {...rect(place)} {...pick(piece)} />
          {piece.use === "sink" && <rect className="symbol" x={x - 14 * scale} y={y - 8 * scale} width={28 * scale} height={16 * scale} rx={3} />}
          {piece.kind === "tall" && <path className="symbol" d={`M${px(place.x)} ${py(place.y)} L${px(place.x + place.width)} ${py(place.y + place.height)}`} />}
        </>
      );
    }
    return (
      <>
        <rect className="appliance" {...rect(place)} />
        {piece.kind === "range" &&
          [[-7, -6], [7, -6], [-7, 6], [7, 6]].map(([a, b]) => <circle key={`${a}${b}`} className="symbol" cx={x + a * scale} cy={y + b * scale} r={4 * scale} />)}
      </>
    );
  };

  /** Names of appliances go on top of all lines. */
  const applianceName = (r: Run, piece: Piece) => {
    if (piece.type !== "appliance" || piece.kind === "range") return null;
    const place = rectOf(r.id, piece.at, piece.width, piece.kind === "fridge" ? FRIDGE_DEPTH : BASE_DEPTH, room);
    const name = piece.kind === "fridge" ? "Fridge" : "Dish";
    if (place.width * scale < name.length * 7.4) return null;
    const { x, y } = center(place);
    return <text key={`name-${r.id}-${piece.at}`} className="appliance-name" x={x} y={y} dy="0.35em" textAnchor="middle">{name}</text>;
  };

  const drawWallCabinet = (r: Run, piece: Piece) => {
    const { x, y, width: w, height: h } = rect(rectOf(r.id, piece.at, piece.width, WALL_DEPTH, room));
    return <rect key={`wall-${r.id}-${piece.at}`} className="wall-cabinet" data-picked={(piece.type === "box" && piece.swapId && piece.swapId === picked) || undefined} x={x} y={y} width={w} height={h} />;
  };

  const counterEdge = (r: Run) => {
    const { x, y, width: w, height: h } = rect(rectOf(r.id, 0, r.length, COUNTER_DEPTH, room));
    // The edge starts where the counter of the back wall ends.
    const start = r.id === "left" || r.id === "right" ? py(36) : y;
    if (r.id === "back") return <line className="counter" x1={x + (run("left") ? 36 * scale : 0)} x2={x + w - (run("right") ? 36 * scale : 0)} y1={y + h} y2={y + h} />;
    if (r.id === "front") return <line className="counter" x1={x} x2={x + w} y1={y} y2={y} />;
    const edge = r.id === "left" ? x + w : x;
    return <line className="counter" x1={edge} x2={edge} y1={start} y2={y + h} />;
  };

  const dimensions = (r: Run) => {
    // `at` places a row of sizes at a distance from the outside of its wall.
    const point = (n: number, at: number): [number, number] => {
      const out = wall + at - 10;
      switch (r.id) {
        case "back": return [px(n), py(0) - out];
        case "front": return [px(n), py(room.depth) + out];
        case "left": return [px(0) - out, py(n)];
        case "right": return [px(room.width) + out, py(n)];
      }
    };
    return (
      <Fragment key={r.id}>
        {chain(r).map((piece) => (
          <Dimension key={piece.at} from={point(piece.at, near)} to={point(piece.at + piece.width, near)} text={`${piece.width}″`} />
        ))}
        {/* The right wall leaves its outer row to the depth of the room. */}
        {r.id !== "right" && <Dimension strong from={point(0, far)} to={point(r.length, far)} text={feet(r.length)} />}
      </Fragment>
    );
  };

  const depthAt = px(room.width) + wall + (run("right") ? far : near) - 10;
  const label = `Plan of the kitchen, ${feet(room.width)} by ${feet(room.depth)}`;

  return (
    <div ref={box} className="plan">
      <svg height={drawnHeight} role="img" aria-label={label}>
        <path
          className="room-wall"
          fillRule="evenodd"
          d={`M${px(-WALL)} ${py(-WALL)}H${px(room.width + WALL)}V${py(room.depth + WALL)}H${px(-WALL)}Z M${px(0)} ${py(0)}V${py(room.depth)}H${px(room.width)}V${py(0)}Z`}
        />
        {!bare && (
          <g className="floor-grid">
            {Array.from({ length: Math.ceil(room.width / 12) - 1 }, (_, i) => <line key={`x${i}`} x1={px((i + 1) * 12)} x2={px((i + 1) * 12)} y1={py(0)} y2={py(room.depth)} />)}
            {Array.from({ length: Math.ceil(room.depth / 12) - 1 }, (_, i) => <line key={`y${i}`} y1={py((i + 1) * 12)} y2={py((i + 1) * 12)} x1={px(0)} x2={px(room.width)} />)}
          </g>
        )}
        {sink && (
          <g className="window">
            <rect x={px(sink.at)} y={py(-WALL)} width={sink.width * scale} height={wall} />
            <line x1={px(sink.at)} x2={px(sink.at + sink.width)} y1={py(-WALL / 2)} y2={py(-WALL / 2)} />
          </g>
        )}
        {runs.map((r) => (
          <g key={r.id}>
            {r.base.map((piece) => <Fragment key={piece.at}>{drawPiece(r, piece)}</Fragment>)}
            {r.base.length > 0 && counterEdge(r)}
            {!bare && r.wall.map((piece) => drawWallCabinet(r, piece))}
          </g>
        ))}
        {island && (
          <g>
            <rect className="island-top" x={px(island.x)} y={py(island.y)} width={island.length * scale} height={ISLAND_DEPTH * scale} />
            {island.boxes.map((b) => (
              <rect
                key={b.at}
                className="cabinet"
                x={px(island.x + b.at)}
                y={py(island.y)}
                width={b.width * scale}
                height={BASE_DEPTH * scale}
                {...pick(b)}
                {...(isIslandLit && { "data-picked": true })}
              />
            ))}
            {!bare && (
              <>
                <text x={px(island.x + island.length / 2)} y={py(island.y + ISLAND_DEPTH) + 20} textAnchor="middle">
                  Island {feet(island.length)} × {feet(ISLAND_DEPTH)}
                </text>
                <Dimension from={[px(island.x + island.length / 2), py(COUNTER_DEPTH)]} to={[px(island.x + island.length / 2), py(island.y)]} text={`${Math.round(island.y - COUNTER_DEPTH)}″`} />
                {run("left") && (
                  <Dimension from={[px(COUNTER_DEPTH), py(island.y + 12)]} to={[px(island.x), py(island.y + 12)]} text={`${Math.floor(island.x - COUNTER_DEPTH)}″`} />
                )}
              </>
            )}
          </g>
        )}
        {!bare && (
          <>
            {runs.flatMap((r) => r.base.map((piece) => applianceName(r, piece)))}
            {runs.map(dimensions)}
            <Dimension strong from={[depthAt, py(0)]} to={[depthAt, py(room.depth)]} text={feet(room.depth)} />
          </>
        )}
      </svg>
    </div>
  );
}
