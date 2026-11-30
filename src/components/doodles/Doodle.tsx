import { memo } from "react";
import { DOODLES, DOODLE_WIDTH, cssFill, printsMisprint, type DoodleKind } from "./doodles";

type Props = {
  kind: DoodleKind;
  /** Width in the parent's units. */
  size: number;
  /** Face left instead of right. */
  flip?: boolean;
  /**
   * "feet": the origin is under the feet (drop-in for the old line-art sprites).
   * "center": the origin is the middle of the drawing (icons, frames).
   */
  anchor?: "feet" | "center";
  /** Drained of colour: penned animals, the world as it is. */
  muted?: boolean;
  /** Draw the off-register second ink (skip for very small or crowded use). */
  misprint?: boolean;
};

/** A riso doodle as an SVG <g>. */
export const Doodle = memo(function Doodle({ kind, size, flip, anchor = "feet", muted, misprint = true }: Props) {
  const d = DOODLES[kind];
  const s = (size / DOODLE_WIDTH) * (d.scale ?? 1);
  const [ax, ay] = d.at;
  const dy = anchor === "feet" ? -d.foot : ay;
  return (
    <g
      transform={`scale(${flip ? -1 : 1} 1) scale(${s}) translate(${ax} ${dy})`}
      style={muted ? { filter: "grayscale(1)", opacity: 0.72 } : undefined}
    >
      {misprint && (
        <g transform="translate(2.2 1.8)" style={{ mixBlendMode: "multiply" }}>
          {d.bits.filter(printsMisprint).map((b, i) => (
            <path key={i} d={b.d} style={{ fill: cssFill(d.misprint) }} />
          ))}
        </g>
      )}
      {d.bits.map((b, i) => (
        <path
          key={i}
          d={b.d}
          style={{ fill: cssFill(b.f ?? "none"), stroke: b.s === false ? "none" : cssFill("ink") }}
          strokeWidth={b.w ?? 1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
});

/** A doodle as a standalone inline icon (HTML). */
export function DoodleIcon({
  kind,
  width = 48,
  className,
  title,
  muted,
}: {
  kind: DoodleKind;
  width?: number;
  className?: string;
  title?: string;
  muted?: boolean;
}) {
  return (
    <svg
      width={width}
      height={width}
      viewBox="-26 -26 52 52"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      overflow="visible"
    >
      <Doodle kind={kind} size={DOODLE_WIDTH} anchor="center" muted={muted} />
    </svg>
  );
}
