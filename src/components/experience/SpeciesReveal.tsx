"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { AssignedLife } from "@/lib/client-api";
import { spriteForSpecies, type SpriteKind } from "@/components/game/sprites";
import { Doodle } from "@/components/doodles/Doodle";
import { gameForLife } from "@/content/game";
import { sfx } from "@/lib/sfx";

type Props = {
  assigned: AssignedLife;
  onContinue: () => void;
};

const SPIN: SpriteKind[] = ["person", "bird", "pig", "fish", "sheep", "deer", "dairyCow", "hen", "calf", "broiler"];

/** "You don't get to choose" → silhouettes flicker like a slot machine → one of them is you. */
export function SpeciesReveal({ assigned, onContinue }: Props) {
  const [phase, setPhase] = useState<"condition" | "spinning" | "revealed">("condition");
  const [i, setI] = useState(0);
  const game = gameForLife(assigned);
  const hero = game.scenes[0]?.hero ?? spriteForSpecies(assigned.species.slug);

  useEffect(() => {
    if (phase !== "spinning") return;
    let n = 0;
    let delay = 90;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      n++;
      setI(n);
      sfx.tick(0.2 + (n % 5) * 0.12);
      delay *= 1.12;
      if (delay > 520) {
        setPhase("revealed");
        sfx.reveal();
        return;
      }
      t = setTimeout(tick, delay);
    };
    t = setTimeout(tick, delay);
    return () => clearTimeout(t);
  }, [phase]);

  const kind = phase === "revealed" ? hero : SPIN[i % SPIN.length]!;

  return (
    <div className="mx-auto w-full max-w-6xl px-6 sm:px-10">
      <AnimatePresence mode="wait">
        {phase === "condition" ? (
          <motion.div
            key="cond"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, filter: "blur(6px)" }}
            transition={{ duration: 0.8 }}
            className="mx-auto max-w-3xl space-y-[5cqh] text-center"
          >
            <h2 className="riso-title font-serif text-[clamp(1.9rem,9cqh,4.5rem)] leading-[1.05] text-void-50">
              You don&apos;t get to choose
              <br />
              <span className="text-dawn-400">what</span> you are born as.
            </h2>
            <button type="button" onClick={() => setPhase("spinning")} className="btn-stamp px-10 py-3.5 text-lg">
              Be born
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="spin"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-[1fr_1fr] items-center gap-8"
            aria-live="polite"
          >
            {/* The life, in a round printed frame */}
            <div className="relative mx-auto aspect-square w-full max-w-[min(100%,62cqh)]">
              <motion.div
                className="absolute inset-0 rounded-full border-[3px] border-[#171513] bg-[#ece4d2]"
                animate={phase === "revealed" ? { scale: [1, 1.04, 1] } : { rotate: i * 12 }}
                transition={{ duration: phase === "revealed" ? 2.4 : 0.1, repeat: phase === "revealed" ? Infinity : 0 }}
                style={{ boxShadow: "6px 6px 0 0 rgb(var(--ink-shadow) / 0.9)" }}
              />
              {phase === "revealed" && (
                <motion.div
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 1.4, ease: "easeOut" }}
                  className="absolute inset-[12%] rounded-full bg-[#de8c32]/30"
                />
              )}
              <svg viewBox="-120 -110 240 180" className="absolute inset-0 h-full w-full" aria-hidden style={{ color: "rgb(var(--void-50))" }}>
                <motion.g
                  key={phase === "revealed" ? "hero" : i}
                  initial={{ opacity: phase === "revealed" ? 0 : 0.35, scale: phase === "revealed" ? 0.8 : 1 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: phase === "revealed" ? 1.2 : 0.08 }}
                >
                  <g transform="translate(0 -20)">
                    <Doodle kind={kind} size={150} anchor="center" muted={phase !== "revealed"} />
                  </g>
                </motion.g>
              </svg>
            </div>

            <div className="space-y-[3cqh]">
              {phase === "revealed" ? (
                <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6, duration: 0.9 }} className="space-y-[3cqh]">
                  <p className="label-type text-dawn-300">I am born as</p>
                  <h2 className="riso-title font-serif text-[clamp(1.75rem,8cqh,4rem)] leading-[1.05] text-void-50">{assigned.title}</h2>
                  <motion.button
                    type="button"
                    onClick={onContinue}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1.4 }}
                    className="btn-stamp px-10 py-3.5 text-lg"
                  >
                    Open my eyes
                  </motion.button>
                </motion.div>
              ) : (
                <p className="label-type animate-pulse text-void-300">Choosing a body…</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
