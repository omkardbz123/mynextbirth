"use client";

import { motion } from "framer-motion";
import type { EarthType } from "@prisma/client";
import type { SpriteKind } from "@/components/game/sprites";
import { Doodle } from "@/components/doodles/Doodle";
import { rand } from "@/components/game/SceneArt";
import { cn } from "@/lib/utils";

type Props = {
  earth: EarthType;
  title: string;
  description: string;
  disabled?: boolean;
  onSelect: () => void;
};

const KINDS: SpriteKind[] = ["dairyCow", "sheep", "hen", "pig", "calf", "broiler"];
const ink = (a = 1) => `rgb(var(--ink) / ${a})`;
const spot = (name: string, a = 1) => `rgb(var(--riso-${name}) / ${a})`;

/** A small printed picture of each world: animals behind bars, or animals roaming. */
function Vignette({ earth }: { earth: EarthType }) {
  const caged = earth === "EXISTING";
  return (
    <svg viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
      {caged ? (
        <>
          {/* Grey shed under one bare bulb */}
          <rect width={400} height={190} style={{ fill: "rgb(var(--void-700))" }} />
          <path d="M0 52 L200 18 L400 52 V190 H0Z" style={{ fill: "rgb(var(--void-600))" }} />
          <circle cx={200} cy={46} r={9} style={{ fill: spot("yellow", 0.9) }} />
          <line x1={200} y1={18} x2={200} y2={37} style={{ stroke: ink(0.7) }} strokeWidth={2} />
          <rect y={150} width={400} height={40} style={{ fill: ink(0.85) }} />
        </>
      ) : (
        <>
          {/* Open sky, sun, green hills */}
          <rect width={400} height={190} style={{ fill: spot("blue", 0.22) }} />
          <circle cx={300} cy={62} r={46} style={{ fill: spot("yellow"), mixBlendMode: "multiply" }} />
          <circle cx={330} cy={84} r={30} style={{ fill: spot("pink", 0.55), mixBlendMode: "multiply" }} />
          <path d="M0 132 Q110 96 230 124 T400 112 V190 H0Z" style={{ fill: spot("green", 0.85), mixBlendMode: "multiply" }} />
          <path d="M0 160 Q140 138 260 156 T400 150 V190 H0Z" style={{ fill: spot("green"), mixBlendMode: "multiply" }} />
          {Array.from({ length: 14 }, (_, i) => (
            <circle key={i} cx={20 + rand(i, 31) * 360} cy={150 + rand(i, 33) * 34} r={3} style={{ fill: spot(i % 2 ? "pink" : "yellow") }} />
          ))}
        </>
      )}

      <g>
        {KINDS.map((k, i) => {
          const x = 40 + i * 62 + rand(i, 3) * 10;
          const y = caged ? 150 : 132 + rand(i, 5) * 34;
          return (
            <g key={k} transform={`translate(${x} ${y})`}>
              <g>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values={caged ? "0 0;0 -1;0 0" : `0 0;${10 + rand(i, 7) * 14} -6;${20 + rand(i, 7) * 20} 0;${10 + rand(i, 7) * 14} -6;0 0`}
                  dur={`${caged ? 2.4 : 5 + rand(i, 2) * 4}s`}
                  repeatCount="indefinite"
                />
                <Doodle kind={k} size={caged ? 46 : 54} muted={caged} flip={!caged && rand(i, 9) > 0.5} />
              </g>
            </g>
          );
        })}
      </g>

      {caged && (
        <g style={{ stroke: ink(0.9) }} strokeWidth={3}>
          {Array.from({ length: 21 }, (_, i) => (
            <line key={i} x1={i * 20} y1={70} x2={i * 20} y2={150} />
          ))}
          <line x1={0} y1={70} x2={400} y2={70} />
          <line x1={0} y1={110} x2={400} y2={110} />
        </g>
      )}
    </svg>
  );
}

export function EarthChoiceCard({ earth, title, description, disabled, onSelect }: Props) {
  const isExisting = earth === "EXISTING";
  return (
    <motion.button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      whileHover={{ y: -6, rotate: isExisting ? -0.8 : 0.8 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "sheet group relative flex h-full w-full flex-col overflow-hidden text-left",
        "disabled:cursor-wait disabled:opacity-70"
      )}
    >
      <div className="h-[clamp(6rem,29cqh,17rem)] w-full border-b-2 border-void-50">
        <Vignette earth={earth} />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-[clamp(0.6rem,2.4cqh,1.5rem)]">
        <h3 className="font-serif text-[clamp(1.15rem,4.2cqh,1.9rem)] leading-tight text-void-50">{title}</h3>
        <p className="text-[clamp(0.8rem,2.4cqh,1rem)] leading-snug text-void-300">{description}</p>
        <span
          className={cn(
            "label-type mt-auto inline-flex w-fit items-center gap-2 rounded-full border-2 border-void-50 px-3 py-1 text-void-50 transition-colors",
            isExisting ? "group-hover:bg-void-50 group-hover:text-void-950" : "bg-riso-green/20 group-hover:bg-riso-green group-hover:text-paper"
          )}
        >
          Be born here <span className="transition-transform group-hover:translate-x-1">→</span>
        </span>
      </div>
    </motion.button>
  );
}
