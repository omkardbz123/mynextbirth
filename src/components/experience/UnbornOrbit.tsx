"use client";

import { Doodle } from "@/components/doodles/Doodle";
import { DOODLES, type DoodleKind } from "@/components/doodles/doodles";

/** The opening illustration: an unborn "?" circled by every life it might be given. */

const INK = "rgb(var(--ink))";
const PAPER = "rgb(var(--paper))";
const spot = (n: "pink" | "yellow" | "blue" | "green", a = 1) => `rgb(var(--riso-${n}) / ${a})`;

const LIVES: DoodleKind[] = ["person", "pig", "hen", "fish", "dairyCow", "bird", "sheep", "deer"];

const R = 150;
const FRAME = 34;

export function UnbornOrbit() {
  return (
    <svg
      viewBox="-210 -210 420 420"
      className="h-full w-full overflow-visible"
      role="img"
      aria-label={`An unborn soul surrounded by the lives it might be given: ${LIVES.map((k) => DOODLES[k].name).join(", ")}.`}
    >
      {/* Spot inks */}
      <circle cx={-18} cy={-20} r={122} style={{ fill: spot("yellow"), mixBlendMode: "multiply" }} />
      <circle cx={62} cy={48} r={84} style={{ fill: spot("pink"), mixBlendMode: "multiply", opacity: 0.75 }} />
      <circle cx={-112} cy={98} r={34} style={{ fill: spot("blue"), mixBlendMode: "multiply", opacity: 0.7 }} />
      <circle cx={128} cy={-118} r={16} style={{ fill: spot("green"), mixBlendMode: "multiply", opacity: 0.8 }} />

      {/* Orbit line */}
      <circle r={R} fill="none" style={{ stroke: INK }} strokeWidth={1.6} strokeDasharray="3 9" opacity={0.6} />

      {/* The unborn */}
      <circle cx={4} cy={4} r={46} style={{ fill: INK }} />
      <circle r={46} style={{ fill: PAPER, stroke: INK }} strokeWidth={3} />
      <text y={20} textAnchor="middle" style={{ fill: INK, fontFamily: "var(--font-display)", fontSize: 60 }}>
        ?
      </text>

      {/* The lives, turning slowly; each one stays upright and sways a little. */}
      <g>
        <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="70s" repeatCount="indefinite" />
        {LIVES.map((kind, i) => {
          const a = (i / LIVES.length) * Math.PI * 2 - Math.PI / 2;
          const x = Math.cos(a) * R;
          const y = Math.sin(a) * R;
          return (
            <g key={kind} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <g>
                <animateTransform attributeName="transform" type="rotate" from="0" to="-360" dur="70s" repeatCount="indefinite" />
                {/* Stamped frame */}
                <circle cx={3.5} cy={3.5} r={FRAME} style={{ fill: INK }} />
                <circle r={FRAME} style={{ fill: PAPER, stroke: INK }} strokeWidth={2.4} />
                <circle r={FRAME - 5} fill="none" style={{ stroke: INK }} strokeWidth={0.9} strokeDasharray="1.5 4" opacity={0.45} />
                <g>
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    values="-5 0 6;5 0 6;-5 0 6"
                    dur={`${3.2 + (i % 3) * 0.7}s`}
                    begin={`${-i * 0.45}s`}
                    repeatCount="indefinite"
                  />
                  <Doodle kind={kind} size={55} anchor="center" />
                </g>
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
