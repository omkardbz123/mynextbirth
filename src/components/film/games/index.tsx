"use client";

/**
 * The three first-person games. Each plays over the frozen last frame of the clip before
 * it: the frame turns into a print (halftone + paper tint) and the game draws, in the
 * same ink-and-paper style as the rest of the journey, only what is right in front of
 * the bird's eyes. The games always fail, as the bird's life does, and the film goes on.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useTransform, type MotionValue } from "framer-motion";
import { sfx } from "@/lib/sfx";

/** Camera shared by the film player and the games (motion values, driven by the player). */
export type Camera = {
  x: MotionValue<number>;
  y: MotionValue<number>;
  scale: MotionValue<number>;
  rotate: MotionValue<number>;
};

export type GameProps = {
  camera: Camera;
  reduced: boolean;
  /** Milliseconds of no input before the bird's body decides for the viewer. */
  idleMs: number;
  /** Called once when the game ends, with how many times the viewer acted. */
  onDone: (inputs: number) => void;
};

const INK = "#171513";
const PAPER = "#f4ecdd";
const FEATHER = "#eeeae2";

/** Ends the game once; counts inputs; ends on its own after a long idle. */
function useGame(idleMs: number, onDone: (n: number) => void) {
  const inputs = useRef(0);
  const done = useRef(false);
  const [ended, setEnded] = useState(false);
  const lastInput = useRef(performance.now());
  const finish = (delay = 0) => {
    if (done.current) return;
    done.current = true;
    setEnded(true);
    setTimeout(() => onDone(inputs.current), delay);
  };
  const touch = () => {
    inputs.current += 1;
    lastInput.current = performance.now();
  };
  // Hard stop, whatever happens.
  useEffect(() => {
    const t = setTimeout(() => finish(), idleMs * 4);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { inputs, done, ended, finish, touch, lastInput };
}

/** Print overlay, instruction strip and the tap surface shared by every game. */
function Shell({
  instruction,
  hint,
  ended,
  onTap,
  children,
}: {
  instruction: string;
  hint: string;
  ended: boolean;
  onTap: (e: React.PointerEvent<HTMLDivElement>) => void;
  children: ReactNode;
}) {
  return (
    <motion.div
      className="absolute inset-0 cursor-pointer touch-none"
      onPointerDown={(e) => !ended && onTap(e)}
      initial={{ opacity: 0 }}
      animate={{ opacity: ended ? 0 : 1 }}
      transition={{ duration: ended ? 1 : 0.8 }}
    >
      {/* The frozen frame becomes a print */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 mix-blend-multiply"
        style={{ background: `radial-gradient(circle, rgb(23 21 19 / .28) 0.8px, transparent 1.2px) 0 0 / 4px 4px` }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 mix-blend-soft-light" style={{ background: PAPER, opacity: 0.3 }} />
      {children}
      <div className="pointer-events-none absolute inset-x-0 top-[13%] flex flex-col items-center gap-2 px-6 text-center">
        <p className="label-type -rotate-1 bg-[#ffc82e] px-3 py-1 text-[#171513] shadow-[3px_3px_0_0_#171513]">{hint}</p>
        <p className="max-w-xl bg-[#f4ecdd] px-3 py-1 font-serif text-[clamp(1rem,4.4cqh,1.6rem)] leading-snug text-[#1f2340]">{instruction}</p>
      </div>
    </motion.div>
  );
}

/** A pulsing ring where to tap. */
function TapRing({ x, y }: { x: string; y: string }) {
  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#ffc82e]"
      style={{ left: x, top: y, boxShadow: `3px 3px 0 0 ${INK}` }}
      animate={{ scale: [0.8, 1.15, 0.8], opacity: [0.9, 0.5, 0.9] }}
      transition={{ duration: 1.4, repeat: Infinity }}
    />
  );
}

/** A heavy white body pressing in from one side, drawn in ink with an off-register misprint. */
function Body({ side, press }: { side: "left" | "right"; press: MotionValue<number> }) {
  // press 0 → just at the edge; 1 → covers half the screen.
  const x = useTransform(press, (p) => `${(side === "left" ? -1 : 1) * (62 - p * 60)}cqw`);
  const pos = side === "left" ? { left: "-14cqw" } : { right: "-14cqw" };
  return (
    <motion.div aria-hidden className="pointer-events-none absolute top-[-8cqh] h-[120cqh] w-[78cqw]" style={{ x, ...pos }}>
      <div className="absolute inset-0 rounded-[50%] bg-[#ff48b0] opacity-40" style={{ transform: `translate(${side === "left" ? 7 : -7}px, 5px)` }} />
      <div
        className="absolute inset-0 rounded-[50%] border-[4px]"
        style={{
          borderColor: INK,
          background: `radial-gradient(ellipse at ${side === "left" ? "80%" : "20%"} 40%, #fff 0%, ${FEATHER} 45%, #d9d3c7 100%)`,
        }}
      />
      {/* feather scallops along the inner edge */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {Array.from({ length: 9 }, (_, i) => {
          const y = 18 + i * 8;
          const xEdge = side === "left" ? 80 + Math.sin(i) * 6 : 20 - Math.sin(i) * 6;
          const d = side === "left" ? -12 : 12;
          return <path key={i} d={`M${xEdge} ${y} q${d / 2} 3 ${d} 0`} fill="none" stroke={INK} strokeWidth={0.8} strokeLinecap="round" vectorEffect="non-scaling-stroke" />;
        })}
      </svg>
    </motion.div>
  );
}

/** Make room: bodies press in from both sides; tap a side to push it back. They keep coming. */
export function CrowdGame({ camera, reduced, idleMs, onDone }: GameProps) {
  const g = useGame(idleMs, onDone);
  const left = useMotionValue(0.15);
  const right = useMotionValue(0.15);
  const pushes = useRef(0);

  useEffect(() => {
    let raf = 0;
    let t0 = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - t0) / 1000);
      t0 = now;
      if (!g.done.current) {
        const idle = now - g.lastInput.current > idleMs;
        // They come back faster after every push, and faster still when you stop.
        const rate = 0.045 + pushes.current * 0.018 + (idle ? 0.12 : 0);
        left.set(Math.min(1, left.get() + rate * dt * (1 + Math.sin(now / 700) * 0.3)));
        right.set(Math.min(1, right.get() + rate * dt * (1 + Math.cos(now / 650) * 0.3)));
        if (left.get() >= 0.97 && right.get() >= 0.97) g.finish(900);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = (e: React.PointerEvent<HTMLDivElement>) => {
    g.touch();
    pushes.current += 1;
    sfx.push();
    // Measured on the game surface itself, so it stays right when the stage is drawn rotated.
    const side = e.nativeEvent.offsetX < e.currentTarget.clientWidth / 2 ? left : right;
    // Each push is a little weaker than the last.
    side.set(Math.max(0, side.get() - Math.max(0.08, 0.3 - pushes.current * 0.025)));
    if (!reduced) {
      const dir = side === left ? -1 : 1;
      void animate(camera.x, [0, dir * 14, 0], { duration: 0.35 });
      void animate(camera.rotate, [0, dir * 0.8, 0], { duration: 0.4 });
    }
  };

  return (
    <Shell hint="Make room" instruction="They press in from both sides. Tap left or right to push them back." ended={g.ended} onTap={tap}>
      <Body side="left" press={left} />
      <Body side="right" press={right} />
      {!g.ended && (
        <>
          <TapRing x="18%" y="62%" />
          <TapRing x="82%" y="62%" />
        </>
      )}
    </Shell>
  );
}

/** Walk to the door: each tap is a step; the legs tire and give way. */
export function WalkGame({ camera, reduced, idleMs, onDone }: GameProps) {
  const g = useGame(idleMs, onDone);
  const [fatigue, setFatigue] = useState(0);
  const fat = useRef(0);
  const steps = useRef(0);

  const collapse = () => {
    if (g.done.current) return;
    sfx.collapse();
    if (!reduced) {
      void animate(camera.y, 90, { duration: 1.1, ease: [0.5, 0, 0.9, 0.6] });
      void animate(camera.rotate, 5, { duration: 1.1 });
      void animate(camera.scale, Math.max(1, camera.scale.get() - 0.05), { duration: 1.1 });
    }
    g.finish(1400);
  };

  // Legs recover a little while resting; a long rest and the body sits down anyway.
  useEffect(() => {
    const t = setInterval(() => {
      if (g.done.current) return;
      if (performance.now() - g.lastInput.current > idleMs) return collapse();
      fat.current = Math.max(0, fat.current - 0.02);
      setFatigue(fat.current);
    }, 200);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = () => {
    g.touch();
    steps.current += 1;
    fat.current = Math.min(1, fat.current + 0.13 + steps.current * 0.02);
    setFatigue(fat.current);
    sfx.step(fat.current);
    if (!reduced) {
      const s = steps.current % 2 ? 1 : -1;
      // The view lurches forward a little; the door hardly gets closer.
      void animate(camera.scale, camera.scale.get() + 0.012, { duration: 0.4 });
      void animate(camera.y, [0, 16 + fat.current * 18, 0], { duration: 0.45 });
      void animate(camera.rotate, [0, s * (1 + fat.current * 2.5), 0], { duration: 0.5 });
    }
    if (fat.current >= 1) collapse();
  };

  return (
    <Shell hint="Walk to the door" instruction="Tap to take a step. Your legs were not built for this body." ended={g.ended} onTap={tap}>
      {/* Breath: the edges darken as the legs tire */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse at 50% 45%, transparent 35%, rgb(23 21 19 / .85) 100%)` }}
        animate={{ opacity: 0.2 + fatigue * 0.8 }}
        transition={{ duration: 0.3 }}
      />
      {/* Legs meter, printed */}
      <div className="pointer-events-none absolute bottom-[16%] left-1/2 flex -translate-x-1/2 items-center gap-2">
        <span className="label-type bg-[#f4ecdd] px-2 py-0.5 text-[#171513]">Legs</span>
        <span className="h-3 w-[min(40cqw,16rem)] border-2 border-[#171513] bg-[#f4ecdd]">
          <motion.span className="block h-full bg-[#de8c32]" animate={{ width: `${(1 - fatigue) * 100}%` }} transition={{ duration: 0.3 }} />
        </span>
      </div>
      {!g.ended && <TapRing x="50%" y="58%" />}
    </Shell>
  );
}

/** Chicken wire, drawn right in front of the eyes. */
function Wire({ bulge }: { bulge: MotionValue<number> }) {
  const scale = useTransform(bulge, (b) => 1 + b * 0.08);
  return (
    <motion.svg aria-hidden className="pointer-events-none absolute inset-[-6%] h-[112%] w-[112%]" style={{ scale }} viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="cg-hex" width="6" height="10.39" patternUnits="userSpaceOnUse">
          <path d="M3 0 L6 1.73 L6 5.2 L3 6.93 L0 5.2 L0 1.73 Z M3 6.93 L3 10.39" fill="none" stroke={INK} strokeWidth="0.6" />
        </pattern>
        <pattern id="cg-hex-hi" width="6" height="10.39" patternUnits="userSpaceOnUse">
          <path d="M3 0 L6 1.73 L6 5.2 L3 6.93 L0 5.2 L0 1.73 Z M3 6.93 L3 10.39" fill="none" stroke="#c9ced4" strokeWidth="0.3" />
        </pattern>
        <radialGradient id="cg-fade" cx="0.5" cy="0.5" r="0.7">
          <stop offset="0.25" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </radialGradient>
        <mask id="cg-mask">
          <rect width="120" height="80" fill="url(#cg-fade)" />
        </mask>
      </defs>
      <g mask="url(#cg-mask)">
        <rect width="120" height="80" fill="url(#cg-hex)" opacity="0.85" />
        <rect width="120" height="80" fill="url(#cg-hex-hi)" transform="translate(-0.4 -0.4)" />
      </g>
    </motion.svg>
  );
}

/** Push the cage door: the wire bulges and the latch rattles, weaker each time. It holds. */
export function CageGame({ camera, reduced, idleMs, onDone }: GameProps) {
  const g = useGame(idleMs, onDone);
  const bulge = useMotionValue(0);
  const latch = useMotionValue(0);
  const pushes = useRef(0);
  const MAX = 7;

  // Idle: the bird gives up.
  useEffect(() => {
    const t = setInterval(() => {
      if (!g.done.current && performance.now() - g.lastInput.current > idleMs) g.finish(600);
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = () => {
    g.touch();
    pushes.current += 1;
    const strength = Math.max(0.15, 1 - pushes.current * 0.13);
    sfx.rattle(strength);
    void animate(bulge, [bulge.get(), strength, 0], { duration: 0.6, ease: "easeOut" });
    void animate(latch, [0, 6 * strength, -5 * strength, 3 * strength, 0], { duration: 0.45 });
    if (!reduced) {
      void animate(camera.scale, [camera.scale.get(), camera.scale.get() + 0.025 * strength, camera.scale.get()], { duration: 0.5 });
      void animate(camera.x, [0, 6 * strength, -4 * strength, 0], { duration: 0.4 });
    }
    if (pushes.current >= MAX) g.finish(900);
  };

  return (
    <Shell hint="Push the cage door" instruction="Tap to push. The wire gives a little. The latch holds." ended={g.ended} onTap={tap}>
      <Wire bulge={bulge} />
      {/* The latch, right of centre */}
      <motion.div aria-hidden className="pointer-events-none absolute right-[22%] top-[46%] h-[9cqh] w-[3.2cqh] border-[3px] border-[#171513] bg-[#9aa3ad]" style={{ x: latch, boxShadow: `4px 4px 0 0 ${INK}` }}>
        <span className="absolute left-1/2 top-1/2 h-[2.4cqh] w-[2.4cqh] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#171513] bg-[#ffc82e]" />
      </motion.div>
      {!g.ended && <TapRing x="50%" y="58%" />}
    </Shell>
  );
}
