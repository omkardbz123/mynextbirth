import type { ReactNode } from "react";
import type { FilmClip } from "@/content/film/types";
import { Backdrop, Barrier, ENV, H, ShopCounter, W, rand } from "@/components/game/SceneArt";
import { Sprite, SpriteDefs, type SpriteKind } from "@/components/game/sprites";
import { Doodle } from "@/components/doodles/Doodle";

const CROWD_CHICK = "#d9c27a";
const CROWD_BIRD = "#cfc9de";

/** A shed floor packed with birds from the camera to the far wall. */
function Hall({ kind, dark }: { kind: SpriteKind; dark?: boolean }) {
  const rows: ReactNode[] = [];
  const R = 15;
  for (let r = 0; r < R; r++) {
    const t = r / (R - 1);
    const y = 262 + 360 * Math.pow(t, 1.35);
    const size = 150 * (0.09 + 0.95 * Math.pow(t, 1.25)) * (kind === "chick" ? 0.7 : 0.8);
    const spacing = Math.max(7, size * 0.58);
    const n = Math.min(110, Math.ceil(W / spacing) + 2);
    const color = kind === "chick" ? CROWD_CHICK : CROWD_BIRD;
    const op = (dark ? 0.18 : 0.28) + 0.42 * t;
    for (let k = 0; k < n; k++) {
      const x = -spacing + k * spacing + (rand(r * 131 + k, 3) - 0.5) * spacing * 0.6 + (r % 2) * spacing * 0.5;
      rows.push(
        <g key={`${r}-${k}`} transform={`translate(${x} ${y + (rand(k, r) - 0.5) * size * 0.15})`}>
          <Sprite kind={kind} size={size} color={color} opacity={op} strokeWidth={1.3 + t} flip={rand(k * 7 + r, 9) > 0.55} />
        </g>
      );
    }
  }
  return <g>{rows}</g>;
}

/** Hatchery belts, each a moving line of chicks. */
function Belts() {
  return (
    <g>
      {[330, 400, 470].map((y, b) => {
        const size = 34 + b * 12;
        const gap = size * 0.7;
        return (
          <g key={y}>
            <line x1={0} y1={y + 4} x2={W} y2={y + 4} stroke="#8b9bb4" strokeWidth={3} opacity={0.6} />
            <g>
              <animateTransform attributeName="transform" type="translate" values={`0 0; ${-gap} 0`} dur={`${0.9 - b * 0.15}s`} repeatCount="indefinite" />
              {Array.from({ length: Math.ceil(W / gap) + 3 }, (_, k) => (
                <g key={k} transform={`translate(${k * gap} ${y})`}>
                  <Sprite kind="chick" size={size} color={CROWD_CHICK} opacity={0.45 + b * 0.15} strokeWidth={1.6} />
                </g>
              ))}
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** Plastic crates stacked high, a bird pressed in every gap. */
function Crates({ x0, x1 }: { x0: number; x1: number }) {
  const cw = 124;
  const ch = 70;
  const cols = Math.floor((x1 - x0) / cw);
  const out: ReactNode[] = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < cols; c++) {
      const x = x0 + c * cw;
      const y = 120 + r * (ch + 6);
      out.push(
        <g key={`${r}-${c}`}>
          <rect x={x} y={y} width={cw - 6} height={ch} fill="#16121f" stroke="#5a6a84" strokeWidth={2} />
          {[0, 1, 2].map((k) => (
            <g key={k} transform={`translate(${x + 22 + k * 38} ${y + ch - 6})`}>
              <Sprite kind="broiler" size={48} color={CROWD_BIRD} opacity={0.5} strokeWidth={1.4} flip={rand(r * 9 + c * 3 + k, 2) > 0.5} />
            </g>
          ))}
          {[1, 2, 3, 4, 5, 6].map((k) => (
            <line key={k} x1={x + (k * (cw - 6)) / 7} y1={y} x2={x + (k * (cw - 6)) / 7} y2={y + ch} stroke="#5a6a84" strokeWidth={2.5} />
          ))}
        </g>
      );
    }
  }
  return <g>{out}</g>;
}

/** A wire cage at the shop front, packed with birds (back rows). */
function Cage() {
  const out: ReactNode[] = [];
  for (let r = 0; r < 2; r++) {
    for (let k = 0; k < 7; k++) {
      out.push(
        <g key={`${r}-${k}`} transform={`translate(${225 + k * 50 + (r % 2) * 22} ${400 + r * 62})`}>
          <Sprite kind="broiler" size={78} color={CROWD_BIRD} opacity={0.45 + r * 0.15} strokeWidth={1.8} flip={rand(k * 3 + r, 4) > 0.5} />
        </g>
      );
    }
  }
  return (
    <g>
      <rect x={200} y={300} width={360} height={170} fill="#120f1a" />
      {out}
    </g>
  );
}

/** The cage's wire, drawn over everyone inside it. */
function CageFront() {
  const lines: ReactNode[] = [];
  for (let x = 200; x <= 560; x += 16) lines.push(<line key={`v${x}`} x1={x} y1={300} x2={x} y2={470} />);
  for (let y = 300; y <= 470; y += 16) lines.push(<line key={`h${y}`} x1={200} y1={y} x2={560} y2={y} />);
  return (
    <g stroke="#a9b4c8" strokeWidth={1.3} opacity={0.75}>
      {lines}
      <rect x={200} y={300} width={360} height={170} fill="none" strokeWidth={3} />
    </g>
  );
}

function Feathers({ still }: { still: boolean }) {
  return (
    <g>
      {Array.from({ length: 10 }, (_, i) => {
        const x = 620 + rand(i, 5) * 340;
        const dur = 4 + rand(i, 7) * 4;
        return (
          <ellipse key={i} cx={x} cy={220 + rand(i, 9) * 120} rx={5} ry={2.2} fill="#f4f3f7" opacity={0.8}>
            {!still && (
              <animateTransform attributeName="transform" type="translate" values={`0 0; ${rand(i, 3) * 40 - 20} 160`} dur={`${dur}s`} begin={`-${rand(i, 11) * dur}s`} repeatCount="indefinite" />
            )}
          </ellipse>
        );
      })}
    </g>
  );
}

function People({
  who,
  floorY,
  blade,
  holding,
}: {
  who: ("worker" | "woman" | "customer" | "butcher")[];
  floorY: number;
  blade?: boolean;
  holding?: boolean;
}) {
  return (
    <g>
      {who.includes("worker") &&
        [430, 470, 545].map((x, i) => (
          <g key={x} transform={`translate(${x} ${300 + i * 4})`}>
            <Sprite kind="person" size={18 + i * 3} color="#0c0a14" strokeWidth={4} />
          </g>
        ))}
      {who.includes("woman") && (
        // On the street side of the cage, crouched, pushing water through the wire
        <g transform={`translate(140 ${floorY}) scale(1 0.8)`}>
          <Sprite kind="person" size={80} color="#9bb8a8" strokeWidth={2.8} />
          <rect x={34} y={-112} width={12} height={22} rx={3} fill="#a9c4d8" opacity={0.9} />
        </g>
      )}
      {who.includes("butcher") && (
        // Behind the counter (the counter is drawn over his legs)
        <g transform={`translate(800 ${floorY - 60})`}>
          <Sprite kind="person" size={84} flip color="#d1cde0" strokeWidth={3} />
          <rect x={-22} y={-128} width={44} height={70} rx={6} fill="#e8e6ef" opacity={0.35} />
          {holding && (
            // A bird held upside down by the legs, wings out
            <g transform="translate(40 -150) rotate(180)">
              <Sprite kind="broiler" size={70} color="#e8e6ef" strokeWidth={2.2} />
            </g>
          )}
          {blade && (
            <g transform="translate(-44 -142) rotate(-35)">
              <rect x={0} y={0} width={10} height={20} rx={2} fill="#4a3a30" />
              <path d="M2 0 L8 0 L6 -46 L2 -38 Z" fill="#e8f0ff" opacity={0.95} />
            </g>
          )}
        </g>
      )}
      {who.includes("customer") && (
        // In front of the counter, on his phone
        <g transform={`translate(660 ${floorY})`}>
          <Sprite kind="person" size={84} color="#a9a2c4" strokeWidth={3} />
          <rect x={30} y={-118} width={12} height={20} rx={3} fill="#f4f3f7" opacity={0.95} />
        </g>
      )}
    </g>
  );
}

/**
 * Stand-in for a clip that hasn't been generated yet, drawn to match its caption:
 * the crowd, the neighbour, the crates, the people.
 */
export function PlaceholderScene({ clip, still }: { clip: FilmClip; still: boolean }) {
  const p = clip.placeholder;
  const spec = ENV[p.env];
  const heroX = p.crowd === "cage" ? 400 : 500;
  // Above the caption band, in the centre third (phones crop the sides).
  const heroY = p.crowd === "hall" ? 485 : p.crowd === "belts" ? 470 : p.crowd === "cage" ? 462 : spec.floorY;
  const heroSize = 150 * (p.heroScale ?? 1) * (p.crowd === "hall" ? 1.25 : 1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
      <SpriteDefs />
      <g transform={p.upsideDown ? `rotate(180 ${W / 2} ${H / 2})` : undefined}>
      <Backdrop env={p.env} still={still} />
      {p.crowd === "hall" && <Hall kind={p.crowdKind ?? "broiler"} dark={p.dark} />}
      {p.crowd === "belts" && <Belts />}
      {p.crowd === "crates" && <Crates x0={p.env === "truck" ? 100 : 20} x1={p.env === "truck" ? 820 : 540} />}
      {p.crowd !== "hall" && p.crowd !== "crates" && p.env !== "shop" && <Barrier env={p.env} flash={false} />}
      {p.people && (
        <People who={p.people.filter((w) => w === "butcher")} floorY={spec.floorY} blade={p.blade} holding={p.blade && !p.upsideDown} />
      )}
      {p.env === "shop" && <ShopCounter />}
      {p.people && <People who={p.people.filter((w) => w !== "butcher")} floorY={spec.floorY} />}
      {p.crowd === "cage" && <Cage />}

      {p.hero && !p.pov && p.crowd === "hall" && (
        <ellipse cx={heroX + (p.neighbour ? heroSize * 0.4 : 0)} cy={heroY - heroSize * 0.2} rx={heroSize * (p.neighbour ? 1.25 : 0.8)} ry={heroSize * 0.45} fill="#120f1d" opacity={0.75} />
      )}
      {p.neighbour && (
        // On her side, feet out: the bird that stopped moving
        <g transform={`translate(${heroX + heroSize * 0.95} ${heroY - 4}) rotate(-80)`}>
          <Doodle kind="broiler" size={heroSize * 0.95} muted />
        </g>
      )}
      {p.hero && !p.pov && (
        // Me: the one coloured doodle in a crowd of line drawings
        <g transform={`translate(${heroX} ${heroY})${p.heroLying ? " scale(1 0.62)" : ""}`}>
          <Doodle kind={p.hero} size={heroSize} />
        </g>
      )}
      {p.crowd === "cage" && <CageFront />}
      {p.feathers && <Feathers still={still} />}
      {p.dark && <rect width={W} height={H} fill="#0a1a3a" opacity={0.45} />}
      </g>
      {p.pov && (
        // My own beak at the bottom of the frame
        <path d="M455 600 L500 548 L545 600 Z" fill="#e9bc7e" opacity={0.85} />
      )}
    </svg>
  );
}
