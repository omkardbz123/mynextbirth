"use client";

import { AnimatePresence, motion } from "framer-motion";

export type Mood = "dawn" | "bloom" | "dusk";

type Blob = { c: string; size: string; x: string; y: string; delay: number; o?: number };

/** Overlapping spot-ink circles, printed with multiply like a risograph. */
const BLOBS: Record<"dawn" | "bloom", Blob[]> = {
  dawn: [
    { c: "--riso-yellow", size: "38cqmax", x: "62%", y: "-12%", delay: 0 },
    { c: "--riso-pink", size: "30cqmax", x: "-8%", y: "48%", delay: -6, o: 0.55 },
    { c: "--riso-blue", size: "22cqmax", x: "80%", y: "62%", delay: -11, o: 0.45 },
    { c: "--riso-green", size: "12cqmax", x: "18%", y: "-6%", delay: -3, o: 0.5 },
  ],
  bloom: [
    { c: "--riso-yellow", size: "34cqmax", x: "64%", y: "-14%", delay: 0 },
    { c: "--riso-green", size: "40cqmax", x: "-12%", y: "55%", delay: -5, o: 0.5 },
    { c: "--riso-blue", size: "18cqmax", x: "82%", y: "66%", delay: -9, o: 0.35 },
  ],
};

/** Little printed sparks scattered over the sky. */
const SPARKS = Array.from({ length: 16 }, (_, i) => ({
  x: (i * 37 + 11) % 97,
  y: (i * 53 + 7) % 91,
  r: (i * 29) % 360,
  s: 10 + ((i * 7) % 10),
}));

/**
 * Background for the journey. Bright and colourful before birth, drained to
 * charcoal and dust in the world as it is, green and sunny in a world without farms.
 */
export function PaperSky({ mood }: { mood: Mood }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      <AnimatePresence>
        {mood !== "dusk" ? (
          <motion.div
            key={mood}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.6 }}
          >
            {BLOBS[mood].map((b, i) => (
              <span
                key={i}
                className="absolute animate-drift rounded-full mix-blend-multiply"
                style={{
                  width: b.size,
                  height: b.size,
                  left: b.x,
                  top: b.y,
                  background: `rgb(var(${b.c}))`,
                  opacity: b.o ?? 0.75,
                  animationDelay: `${b.delay}s`,
                }}
              />
            ))}
            {/* An orbit, like a pencil line on the print. */}
            <svg className="absolute left-1/2 top-1/2 h-[120cqmax] w-[120cqmax] -translate-x-1/2 -translate-y-1/2 animate-spin-slow opacity-25">
              <circle cx="50%" cy="50%" r="34%" fill="none" style={{ stroke: "rgb(var(--ink))" }} strokeWidth="1.5" strokeDasharray="2 14" />
              <circle cx="50%" cy="50%" r="44%" fill="none" style={{ stroke: "rgb(var(--ink))" }} strokeWidth="1" strokeDasharray="1 22" />
            </svg>
            {SPARKS.map((s, i) => (
              <svg
                key={i}
                viewBox="0 0 20 20"
                className="absolute animate-pulse-soft"
                style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, transform: `rotate(${s.r}deg)`, animationDelay: `${-i * 0.7}s` }}
              >
                <path d="M10 1V19M1 10H19" style={{ stroke: "rgb(var(--ink))" }} strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="dusk"
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2 }}
          >
            {/* One weak lamp overhead, and dust hanging in its light. */}
            <span
              className="absolute left-1/2 top-[-30cqmax] h-[60cqmax] w-[60cqmax] -translate-x-1/2 rounded-full"
              style={{ background: "radial-gradient(circle, rgb(var(--dawn-500) / 0.16) 0%, transparent 65%)" }}
            />
            {SPARKS.map((s, i) => (
              <span
                key={i}
                className="absolute animate-float rounded-full bg-void-300"
                style={{
                  left: `${(s.x * 1.3) % 100}%`,
                  top: `${s.y}%`,
                  width: 2 + (i % 3),
                  height: 2 + (i % 3),
                  opacity: 0.25,
                  animationDelay: `${-i * 0.9}s`,
                  animationDuration: `${8 + (i % 5) * 2}s`,
                }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
