/**
 * The doodle set: every animal (and the person) as a small riso-style drawing.
 * Flat spot-ink fills, an ink outline, and a second ink printed slightly off-register.
 *
 * Pure data (no React) so it renders both in the browser (CSS theme variables) and on
 * the server for share images (literal colours). Each drawing faces right, is about
 * 46 units wide, and sits roughly centred on (0, 0).
 */
import type { SpriteKind } from "@/components/game/sprites";

export type DoodleKind = SpriteKind;

/** Spot inks. A fill is "none", an ink name, or "ink/alpha" e.g. "pink/0.75". */
export type InkName = "ink" | "paper" | "pink" | "yellow" | "blue" | "green" | "orange";
export type Fill = "none" | InkName | `${InkName}/${number}`;

/** One drawn piece, back to front. Default: outlined with ink. s: false = fill only. */
export type Bit = { d: string; f?: Fill; s?: false; w?: number };

export type Drawing = {
  name: string;
  /** Colour of the off-register second print. */
  misprint: Fill;
  bits: Bit[];
  /** Nudge that centres the drawing on (0, 0). */
  at: [number, number];
  /** y of the lowest point (feet), before the nudge. */
  foot: number;
  /** Optional size tweak relative to the others (a chick is small). */
  scale?: number;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Circle / ellipse as a path, so everything is one element type. */
export const ell = (cx: number, cy: number, rx: number, ry = rx) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
const dot = (cx: number, cy: number, r = 1.1): Bit => ({ d: ell(cx, cy, r), f: "ink", s: false });
const line = (d: string, w = 1.6): Bit => ({ d, f: "none", w });
const fill = (d: string, f: Fill): Bit => ({ d, f });
const blot = (d: string, f: Fill): Bit => ({ d, f, s: false });

// ---------------------------------------------------------------------------
// Drawings
// ---------------------------------------------------------------------------

const PERSON: Drawing = {
  name: "a person",
  misprint: "pink/0.6",
  at: [0, -1],
  foot: 18.5,
  bits: [
    line("M-3.5 9.5V18.5M3.5 9.5V18.5", 2.4),
    line("M-3.5 18.5h-3M3.5 18.5h3", 2.2),
    line("M-6.5 -1.5L-10.5 7M6.5 -1.5L10.5 7", 2.2),
    fill("M-6.5 -2.5Q-6.5 -5 -4 -5H4Q6.5 -5 6.5 -2.5L8 10H-8Z", "blue"),
    fill(ell(0, -12.5, 7.2), "paper"),
    fill("M-7.2 -13Q-7 -20.5 0 -20.5Q7 -20.5 7.2 -13Q4 -16.5 0 -15.5Q-3.5 -16.5 -7.2 -13Z", "ink"),
    blot(ell(-4.4, -10.2, 1.5), "orange/0.7"),
    blot(ell(4.4, -10.2, 1.5), "orange/0.7"),
    dot(-2.4, -12.2, 0.95),
    dot(2.4, -12.2, 0.95),
    line("M-1.8 -9.2Q0 -7.8 1.8 -9.2", 1.3),
  ],
};

/** A round, happy pig: bean body, big head, floppy ear folded forward, button snout. */
const PIG: Drawing = {
  name: "a pig",
  misprint: "yellow/0.7",
  at: [-1, -2.5],
  foot: 18,
  bits: [
    fill("M-12 8Q-12 18 -9.5 18Q-7 18 -7 8ZM-4.5 10Q-4.5 18 -2 18Q0.5 18 0.5 10ZM3 10Q3 18 5.5 18Q8 18 8 10ZM8.5 8Q8.5 18 11 18Q13.5 18 13.5 8Z", "pink/0.75"),
    line("M-15.8 -0.5q-5 -1.5 -3.4 -5.2q1.6 -2.6 3.2 -0.6q1 2 -1.6 2.2", 1.5),
    fill(ell(-2, 2.5, 14.5, 10.5), "pink/0.75"),
    fill(ell(10.5, -1.5, 8.6, 8.2), "pink/0.75"),
    fill("M6.6 -8.4Q7.6 -15.6 13.8 -12.4Q11.6 -10.6 11.4 -6.6Q9 -8.8 6.6 -8.4Z", "pink"),
    fill("M16.2 -2.6Q16.2 -5.6 18.9 -5.6Q21.8 -5.6 21.8 -2Q21.8 1.6 18.9 1.6Q16.2 1.6 16.2 -2.6Z", "pink"),
    dot(18.2, -2.6, 0.75),
    dot(20.2, -2.6, 0.75),
    dot(12.4, -3.6, 1.2),
    blot(ell(9.6, 1.6, 2, 1.3), "pink"),
    line("M15.6 4q1.6 1.6 3.6 0.4", 1.2),
    line("M-8 -2.5q4 -2.5 8 -1.5", 1.1),
  ],
};

const HEN: Drawing = {
  name: "a hen",
  misprint: "pink/0.55",
  at: [-1.5, -1],
  foot: 19,
  bits: [
    line("M-3 13.5V19M3 13.5V19", 2),
    line("M-5.5 19h5M0.5 19h5", 1.8),
    fill("M-10 0Q-19 -5 -17.5 -15.5Q-12 -9 -7 -7Z", "orange/0.85"),
    fill(ell(-1, 4, 13, 10), "yellow"),
    fill("M5 -12.5q0.5 -4.5 3.2 -1.6q1.4 -4.4 3.8 -0.6q2.4 -3.2 3.3 1.5Z", "pink"),
    fill(ell(9.5, -7, 7), "yellow"),
    fill("M15.8 -8.6L21 -6.8L15.8 -5Z", "orange"),
    fill("M14.6 -3.6q1.4 4.4 -1.8 3.4q-1.2 -1.6 0 -3.2Z", "pink"),
    dot(10.6, -8.4, 1.15),
    line("M-8 2.5q5 7 12 0", 1.4),
    line("M-5 5.5q3 3 6 0", 1.1),
  ],
};

/** The meat chicken: white, heavy-bodied, small comb. */
const BROILER: Drawing = {
  name: "a chicken",
  misprint: "yellow/0.75",
  at: [-1.5, -1],
  foot: 19,
  bits: [
    line("M-3.5 14V19M3.5 14V19", 2.2),
    line("M-6 19h5M1 19h5", 1.8),
    fill("M-11 -1Q-18 -5 -16.5 -12.5Q-12 -8 -8 -7Z", "paper"),
    fill(ell(-1.5, 4, 14, 10.5), "paper"),
    fill("M6 -12q0.6 -3.6 2.8 -1.4q1.4 -3.6 3.4 -0.4q2 -2.4 2.6 1.4Z", "pink"),
    fill(ell(10, -6.5, 6.6), "paper"),
    fill("M16 -8L20.8 -6.3L16 -4.6Z", "orange"),
    fill("M14.8 -3.2q1.2 3.8 -1.6 3q-1 -1.4 0 -2.8Z", "pink"),
    dot(11, -7.8, 1.15),
    line("M-9 2q6 7.5 13 0", 1.4),
    line("M-6 5q3.5 3.2 7 0", 1.1),
  ],
};

const CHICK: Drawing = {
  name: "a chick",
  misprint: "orange/0.5",
  at: [-1.5, -2],
  foot: 15.5,
  scale: 0.9,
  bits: [
    line("M-2.5 11.5V15.5M2.5 11.5V15.5", 1.8),
    line("M-4.5 15.5h4M0.5 15.5h4", 1.6),
    fill(ell(-1, 4, 10, 8.5), "yellow"),
    fill(ell(6, -5.5, 6), "yellow"),
    fill("M11.5 -6.5L15.5 -5L11.5 -3.5Z", "orange"),
    line("M5 -11.3q0.8 -3.2 2.6 -1.2", 1.3),
    line("M-6 3q4 5 8 0", 1.3),
    dot(7.4, -6.6, 1.1),
    blot(ell(8.6, -3.4, 1.4, 1), "pink"),
  ],
};

const FISH: Drawing = {
  name: "a fish",
  misprint: "yellow/0.7",
  at: [-2, 1],
  foot: 12,
  bits: [
    fill("M-12 0L-21.5 -8.5L-19 0L-21.5 8.5Z", "blue/0.85"),
    fill("M-3 -8.5Q1 -16 8.5 -10Z", "blue/0.85"),
    fill("M-1 8Q2 13 6 9Z", "blue/0.85"),
    fill("M-14 0Q-4 -13 10 -9Q19 -6.5 21.5 0Q19 6.5 10 9Q-4 13 -14 0Z", "blue/0.85"),
    line("M7.5 -6.5q-3.5 6.5 0 13", 1.4),
    line("M-6 -3q2.4 3 0 6M-1 -4.5q2.6 4.5 0 9", 1.1),
    fill(ell(14.2, -2.2, 2.6), "paper"),
    dot(14.7, -2.2, 1.15),
    line("M21 1.6q-1.2 1.2 -2.6 0.3", 1.2),
    { d: ell(25, -8.5, 1.6), f: "none", w: 1.2 },
    { d: ell(25.5, -13.5, 1.1), f: "none", w: 1.1 },
  ],
};

const SHRIMP: Drawing = {
  name: "a shrimp",
  misprint: "pink/0.5",
  at: [1, -1],
  foot: 15,
  bits: [
    line("M-14 -4Q-20 -12 -16 -19M-13 -2.5Q-22 -6 -21 -13", 1.2),
    line("M-6 2l-1.5 5M-1 3l-1 5M4 3l-0.5 5", 1.2),
    fill("M7 8L3 15.5L11 13.5Z", "orange/0.8"),
    fill("M-14.5 -4Q-2 -16.5 12 -8.5Q20 -2 14.5 7.5Q10.5 12 6 8.5Q11 2.5 6.5 -1.5Q-2 -7 -12 2Q-16 0 -14.5 -4Z", "orange/0.8"),
    line("M-3 -8.5q2.5 4 -0.5 8.5M3 -8.5q2.6 4 0 8M8.5 -6q2 3.5 -0.5 7", 1.1),
    dot(-10.5, -4.2, 1.1),
  ],
};

/** Cows share one drawing: coat colour, patches and horns vary. */
function cowBits(coat: Fill, opts: { spots: boolean; horns: boolean }): Bit[] {
  return [
    fill("M-12.5 6v10h3.6V6M-6.5 6v10h3.6V6M3.5 6v10h3.6V6M8.5 6v10h3.6V6", coat),
    line("M-15 -4q-5.5 3 -4 10.5", 1.4),
    blot(ell(-18.6, 7.4, 1.6), "ink"),
    fill("M-15 -5Q-15 -9 -11 -9H9Q13 -9 13 -5V5Q13 9 9 9H-11Q-15 9 -15 5Z", coat),
    ...(opts.spots
      ? [
          blot("M-9.5 -9Q-4 -9.5 -4.6 -4Q-6.5 0.5 -11 -2.6Q-13.4 -7.2 -9.5 -9Z", "ink"),
          blot("M1.5 0.5q4 -3 7 0.5q1.4 4.5 -3.2 5.2q-5.4 0 -3.8 -5.7Z", "ink"),
        ]
      : [line("M-9 -1q6 3 13 0", 1.1)]),
    ...(opts.horns ? [line("M11 -15.5q-2.6 -4.2 0.8 -5.5M20 -15.5q2.6 -4.2 -0.8 -5.5", 1.6)] : []),
    fill("M10.5 -12.5L5.5 -13.8L9 -9.5Z", coat),
    fill("M21.5 -12.5L26 -13.8L22.5 -9.5Z", coat),
    fill("M10 -12Q10 -17 16 -17Q22 -17 22 -12V-4H10Z", coat),
    fill("M10.5 -4Q10.5 -7 16 -7Q21.5 -7 21.5 -4Q21.5 3 16 3Q10.5 3 10.5 -4Z", "pink/0.6"),
    dot(13.4, -11, 1.1),
    dot(18.6, -11, 1.1),
    dot(14, -1.6, 0.8),
    dot(18, -1.6, 0.8),
  ];
}

const DAIRY_COW: Drawing = { name: "a cow", misprint: "yellow/0.7", at: [-2.5, 1], foot: 16, bits: cowBits("paper", { spots: true, horns: true }) };
const CALF: Drawing = { name: "a calf", misprint: "pink/0.5", at: [-2.5, 1], foot: 16, scale: 0.85, bits: cowBits("paper", { spots: true, horns: false }) };
const BEEF: Drawing = { name: "a bullock", misprint: "pink/0.5", at: [-2.5, 1], foot: 16, bits: cowBits("orange/0.75", { spots: false, horns: true }) };

const BIRD: Drawing = {
  name: "a wild bird",
  misprint: "blue/0.5",
  at: [0, 3],
  foot: 9.7,
  bits: [
    fill("M-8.5 2.5L-19 -1.5L-17.5 7Z", "green/0.85"),
    fill(ell(0, 2.5, 10.5, 7.2), "green/0.85"),
    fill("M-6 6.5Q0 11 6 6.5Q0 8.5 -6 6.5Z", "yellow"),
    fill(ell(9, -3, 5.8), "green/0.85"),
    fill("M14.4 -4.4L19.6 -2.6L14.4 -0.8Z", "orange"),
    fill("M-5 1Q-10 -13 4 -17Q1 -8 4.5 0Z", "green/0.85"),
    line("M-1.5 -3.5q1 -5 3.5 -9", 1.1),
    dot(10.2, -4, 1.1),
  ],
};

/** Sheep wool: bumps around an ellipse, then the middle painted over to hide inner arcs. */
const WOOL: Bit[] = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2;
  return fill(ell(-1 + Math.cos(a) * 12, 2 + Math.sin(a) * 7.5, 5.4), "paper");
});

const SHEEP: Drawing = {
  name: "a sheep",
  misprint: "pink/0.55",
  at: [0, -2],
  foot: 18,
  bits: [
    line("M-8 9v8M-3 10v8M4 10v8M9 9v8", 2.4),
    ...WOOL,
    blot(ell(-1, 2, 12, 7.5), "paper"),
    line("M-6 1q2 -2 4 0M1 3q2 -2 4 0", 1.1),
    fill("M10 -7L5.5 -4.8L10 -3Z", "ink"),
    fill(ell(13, -2.5, 5, 6.6), "ink"),
    fill(ell(12.2, -8.6, 3.2), "paper"),
    blot(ell(14.6, -3.4, 1), "paper"),
    blot(ell(13.4, 1.6, 1.4, 0.9), "pink"),
  ],
};

/** A standing deer: slim legs with dark hooves, spotted back, upright neck, soft ears. */
const DEER: Drawing = {
  name: "a deer",
  misprint: "yellow/0.7",
  at: [-2, 4],
  foot: 17.5,
  bits: [
    line("M-10 5V17M-6.5 6V17M3.5 6V17M7.5 5V17", 1.9),
    line("M-10 16.2V17.6M-6.5 16.2V17.6M3.5 16.2V17.6M7.5 16.2V17.6", 3),
    fill("M-13.6 -1.6Q-16.6 -4.6 -15.6 -6.4Q-12.6 -5.4 -11.6 -2.4Z", "paper"),
    fill(ell(-2, 1.5, 12.5, 7), "orange/0.8"),
    blot("M-10 5.5Q-2 9 6 5.5Q-2 7.2 -10 5.5Z", "paper"),
    blot(ell(-7, -1.5, 1.2), "paper"),
    blot(ell(-2.5, -2.8, 1.2), "paper"),
    blot(ell(-4.6, 1.8, 1.1), "paper"),
    blot(ell(1.2, 0.2, 1), "paper"),
    fill("M4 -1.5L8 -12.5Q9.4 -14 11.4 -13.2L11.8 -1.5Q8 2.5 4 -1.5Z", "orange/0.8"),
    line("M9.6 -16.8L8.2 -21.4M8.2 -21.4L6.2 -23.6M8.2 -21.4L10 -24.2M12.8 -17.2L13.8 -21.8M13.8 -21.8L12.4 -24.4M13.8 -21.8L16.4 -23.6", 1.4),
    fill("M9.4 -15.6Q4.4 -18.4 4.2 -15.4Q5.6 -13 9.2 -13.6Z", "orange/0.8"),
    fill("M8 -13.8Q8 -18 12 -17.6Q15 -17.2 16.4 -15.2L20 -13Q21.6 -11.6 20.4 -10.2Q19.4 -9.2 16.8 -9.6L11.6 -9.4Q8 -9.6 8 -13.8Z", "orange/0.8"),
    dot(13.4, -13.8, 1.15),
    dot(20.3, -11.9, 0.95),
    blot(ell(12.6, -10.8, 1.3, 0.9), "pink/0.8"),
  ],
};

export const DOODLES: Record<DoodleKind, Drawing> = {
  person: PERSON,
  pig: PIG,
  hen: HEN,
  broiler: BROILER,
  maleChick: CHICK,
  chick: CHICK,
  fish: FISH,
  shrimp: SHRIMP,
  dairyCow: DAIRY_COW,
  calf: CALF,
  beefCattle: BEEF,
  bird: BIRD,
  sheep: SHEEP,
  deer: DEER,
};

/** Nominal drawing width, used to turn a requested size into a scale. */
export const DOODLE_WIDTH = 46;

// ---------------------------------------------------------------------------
// Colours
// ---------------------------------------------------------------------------

const VAR: Record<InkName, string> = {
  ink: "--ink",
  paper: "--paper",
  pink: "--riso-pink",
  yellow: "--riso-yellow",
  blue: "--riso-blue",
  green: "--riso-green",
  orange: "--riso-orange",
};

/** Fixed colours for server-rendered images (the dawn theme). */
const RGB: Record<InkName, string> = {
  ink: "31 35 64",
  paper: "244 236 221",
  pink: "255 72 176",
  yellow: "255 200 46",
  blue: "0 120 191",
  green: "0 169 92",
  orange: "255 108 47",
};

function split(f: Fill): [InkName, number] {
  const [n, a] = f.split("/");
  return [n as InkName, a === undefined ? 1 : Number(a)];
}

/**
 * CSS colour. Spot inks follow the page theme (muted in the world as it is); ink and
 * paper stay fixed, so a doodle always reads like a printed sticker, even on dark pages.
 */
export function cssFill(f: Fill): string {
  if (f === "none") return "none";
  const [n, a] = split(f);
  if (n === "ink" || n === "paper") return `rgb(${RGB[n]} / ${a})`;
  return `rgb(var(${VAR[n]}) / ${a})`;
}

/** Literal colour for server rendering. */
export function rgbFill(f: Fill): string {
  if (f === "none") return "none";
  const [n, a] = split(f);
  const [r, g, b] = RGB[n].split(" ");
  return `rgba(${r},${g},${b},${a})`;
}

/** Fills that get the off-register second print (not ink, not empty). */
export function printsMisprint(b: Bit): boolean {
  return b.f !== undefined && b.f !== "none" && b.f !== "ink";
}

/** Standalone SVG markup (server: share images). Centred in a 52 × 52 box. */
export function doodleSvg(kind: DoodleKind, width: number): string {
  const d = DOODLES[kind];
  const s = d.scale ?? 1;
  const under = d.bits
    .filter(printsMisprint)
    .map((b) => `<path d="${b.d}" fill="${rgbFill(d.misprint)}"/>`)
    .join("");
  const over = d.bits
    .map(
      (b) =>
        `<path d="${b.d}" fill="${rgbFill(b.f ?? "none")}" stroke="${b.s === false ? "none" : rgbFill("ink")}" stroke-width="${b.w ?? 1.6}" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join("");
  const h = width;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="-26 -26 52 52"><g transform="scale(${s}) translate(${d.at[0]} ${d.at[1]})"><g transform="translate(2.2 1.8)">${under}</g>${over}</g></svg>`;
}
