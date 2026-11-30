"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useSpring } from "framer-motion";
import type { AssignedLife } from "@/lib/client-api";
import { apiExperienceEvent, apiOpenStage } from "@/lib/client-api";
import type { Consumption } from "@/lib/impact";
import { gameForLife, pickOrder } from "@/content/game";
import type { GameAction, GameScene, Move } from "@/content/game/types";
import { Backdrop, Barrier, ENV, H, W, crowdPositions, rand } from "./SceneArt";
import { Sprite, SpriteDefs, type SpriteKind } from "./sprites";
import { Doodle } from "@/components/doodles/Doodle";
import { cn } from "@/lib/utils";

type Props = {
  journeyPublicId: string;
  assigned: AssignedLife;
  /** A/B: show the people at the fence. */
  showEncounter: boolean;
  consumption: Consumption | null;
  onEscapeAttempt: () => void;
  onEncounterViewed: () => void;
  onDone: () => void;
};

type Speaker = "me" | "activist" | "consumer";
type Beat = {
  speaker: Speaker;
  text: string;
  /** Plays when the beat starts. */
  cue?: "activist-in" | "act" | "consumer-in" | "leave";
  /** The player must press this to continue. */
  voice?: { label: string; outcome: string };
};

const HERO_SIZE = 150;
const HERO_COLOR = "#f9c784";

function useReducedMotion() {
  const [rm, setRm] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setRm(mq.matches);
    const on = () => setRm(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return rm;
}

/** Types text out; a tap finishes it at once. */
function useTypewriter(text: string, instant: boolean) {
  const [n, setN] = useState(instant ? text.length : 0);
  useEffect(() => {
    if (instant) {
      setN(text.length);
      return;
    }
    setN(0);
    const id = setInterval(() => {
      setN((v) => {
        if (v >= text.length) {
          clearInterval(id);
          return v;
        }
        return v + 1;
      });
    }, 26);
    return () => clearInterval(id);
  }, [text, instant]);
  return { shown: text.slice(0, n), done: n >= text.length, finish: () => setN(text.length) };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const MOVE_ICON: Record<Move, string> = {
  run: "→",
  push: "⇥",
  call: "◌",
  jump: "↑",
  dive: "↓",
  rest: "◡",
  turn: "←",
};

export function LifeGame({
  journeyPublicId,
  assigned,
  showEncounter,
  consumption,
  onEscapeAttempt,
  onEncounterViewed,
  onDone,
}: Props) {
  const game = useMemo(() => gameForLife(assigned), [assigned]);
  const reduced = useReducedMotion();

  const [sceneIdx, setSceneIdx] = useState(0);
  const [phase, setPhase] = useState<"card" | "play" | "ending">("card");
  const [beatIdx, setBeatIdx] = useState(0);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [triedHere, setTriedHere] = useState(0);
  const [showAftermath, setShowAftermath] = useState(false);
  const [voiceDone, setVoiceDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showSources, setShowSources] = useState(false);
  const [endingIdx, setEndingIdx] = useState(0);

  // Scene effects
  const [flash, setFlash] = useState(false);
  const [rings, setRings] = useState<{ id: number; who: "hero" | "beyond" }[]>([]);
  const [pose, setPose] = useState<"stand" | "rest">("stand");
  const [facing, setFacing] = useState<1 | -1>(1);
  const [people, setPeople] = useState<{ activist: boolean; consumer: boolean }>({ activist: false, consumer: false });
  const [propOn, setPropOn] = useState(false);
  const [speaking, setSpeaking] = useState<Speaker | null>(null);

  const scene: GameScene = game.scenes[sceneIdx]!;
  const spec = ENV[scene.env];
  const heroScale = scene.heroScale ?? 1;
  const heroHalf = (HERO_SIZE * heroScale) / 2;

  const heroX = useMotionValue(spec.heroX);
  const heroY = useMotionValue(0);
  const shakeX = useMotionValue(0);
  const cam = useSpring(0, { stiffness: 70, damping: 22 });

  // Camera: on narrow screens the view is narrower than the world and follows the hero.
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [viewW, setViewW] = useState(W);
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const r = e!.contentRect;
      setViewW(Math.max(420, Math.min(W, (H * r.width) / Math.max(r.height, 1))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const focusOn = useCallback(
    (x: number) => cam.set(-Math.max(0, Math.min(W - viewW, x - viewW / 2))),
    [cam, viewW]
  );
  useEffect(() => heroX.on("change", (x) => !people.activist && focusOn(x)), [heroX, focusOn, people.activist]);
  useEffect(() => {
    if (people.activist) focusOn(Math.min(spec.heroX + 280, 620));
    else focusOn(heroX.get());
  }, [people.activist, focusOn, heroX, spec.heroX]);

  // Beats: the scene's lines, then (variant permitting) the people at the fence.
  const order = useMemo(
    () => (scene.encounter ? pickOrder(scene.encounter.consumer, assigned.products ?? [], consumption) : ""),
    [scene.encounter, assigned.products, consumption]
  );
  const beats: Beat[] = useMemo(() => {
    const b: Beat[] = scene.lines.map((text) => ({ speaker: "me" as const, text }));
    const enc = scene.encounter;
    if (enc && showEncounter) {
      const fill = (t: string) => t.replaceAll("{order}", order);
      b.push({ speaker: "me", text: enc.activist.arrive, cue: "activist-in" });
      b.push({ speaker: "me", text: enc.activist.act, cue: "act" });
      b.push({ speaker: "activist", text: `“${enc.activist.says}”` });
      b.push({ speaker: "me", text: fill(enc.consumer.arrive), cue: "consumer-in" });
      for (const line of enc.consumer.says) b.push({ speaker: "consumer", text: `“${fill(line)}”` });
      b.push({ speaker: "me", text: "", voice: enc.voice });
      b.push({ speaker: "me", text: fill(enc.closing), cue: "leave" });
    } else if (enc) {
      b.push({ speaker: "me", text: enc.closing.split(".")[0] + "." });
    }
    return b;
  }, [scene, showEncounter, order]);

  const beat = beats[Math.min(beatIdx, beats.length - 1)]!;
  const beatsDone = beatIdx >= beats.length - 1 && (!beat.voice || voiceDone);
  const actions = scene.actions ?? [];
  const inActions = beatsDone && actions.length > 0;

  const dialogText =
    phase !== "play"
      ? ""
      : showAftermath && scene.aftermath
        ? scene.aftermath
        : outcome ??
          (beat.voice ? (voiceDone ? beat.voice.outcome : "") : beat.text);
  const tw = useTypewriter(dialogText, reduced);

  // Reset everything when a scene starts.
  const opened = useRef(new Set<string>());
  useEffect(() => {
    setPhase("card");
    setBeatIdx(0);
    setOutcome(null);
    setTriedHere(0);
    setShowAftermath(false);
    setVoiceDone(false);
    setPose("stand");
    setFacing(1);
    setPeople({ activist: false, consumer: false });
    setPropOn(false);
    setSpeaking(null);
    setShowSources(false);
    heroX.set(ENV[scene.env].heroX);
    heroY.set(0);
    focusOn(ENV[scene.env].heroX);
    const stage = assigned.stages.find((s) => s.slug === scene.stageSlug);
    if (stage && !opened.current.has(stage.id)) {
      opened.current.add(stage.id);
      void apiOpenStage(journeyPublicId, stage.id).catch(() => {});
    }
    const t = setTimeout(() => setPhase("play"), reduced ? 300 : 1700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per scene
  }, [sceneIdx]);

  // Cues for encounter beats.
  useEffect(() => {
    if (phase !== "play") return;
    setSpeaking(beat.speaker === "me" ? null : beat.speaker);
    if (beat.cue === "activist-in") {
      setPeople((p) => ({ ...p, activist: true }));
      onEncounterViewed();
      const stage = assigned.stages.find((s) => s.slug === scene.stageSlug);
      void apiExperienceEvent({ journeyPublicId, type: "ENCOUNTER_VIEWED", lifeStageId: stage?.id });
    }
    if (beat.cue === "act") setPropOn(true);
    if (beat.cue === "consumer-in") setPeople((p) => ({ ...p, consumer: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fire once per beat
  }, [beatIdx, phase]);

  // ── Effects ─────────────────────────────────────────────
  const ringId = useRef(0);
  const ring = useCallback((who: "hero" | "beyond") => {
    const id = ++ringId.current;
    setRings((r) => [...r, { id, who }]);
    setTimeout(() => setRings((r) => r.filter((x) => x.id !== id)), 1800);
  }, []);

  const shake = useCallback(async () => {
    setFlash(true);
    setTimeout(() => setFlash(false), 260);
    if (navigator.vibrate) navigator.vibrate(40);
    if (!reduced) await animate(shakeX, [0, -12, 10, -6, 4, 0], { duration: 0.4 });
  }, [reduced, shakeX]);

  const dur = (d: number) => (reduced ? 0 : d);
  const limitRight = spec.barrierX !== null ? spec.barrierX - heroHalf - 6 : W - 40 - heroHalf;
  const limitLeft = spec.minX + heroHalf;

  const bump = useCallback(async () => {
    await shake();
    await animate(heroX, heroX.get() - 50 * facing, { duration: dur(0.35), ease: "easeOut" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shake, heroX, facing, reduced]);

  const walkTo = useCallback(
    async (x: number, speed = 320) => {
      const from = heroX.get();
      if (Math.abs(x - from) < 2) return;
      setFacing(x >= from ? 1 : -1);
      setPose("stand");
      await animate(heroX, x, { duration: dur(Math.abs(x - from) / speed), ease: "easeInOut" });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [heroX, reduced]
  );

  const playMove = useCallback(
    async (move: Move) => {
      switch (move) {
        case "run":
          await walkTo(limitRight, 420);
          if (spec.barrierX !== null) await bump();
          break;
        case "push":
          await walkTo(limitRight, 260);
          for (let i = 0; i < 3; i++) {
            await animate(heroX, limitRight + 10, { duration: dur(0.12) });
            setFlash(true);
            await animate(heroX, limitRight - 4, { duration: dur(0.18) });
            setFlash(false);
          }
          await shake();
          break;
        case "call":
          ring("hero");
          await sleep(350);
          ring("hero");
          if (scene.beyond) {
            await sleep(700);
            ring("beyond");
            await sleep(300);
            ring("beyond");
          }
          break;
        case "jump": {
          const cramped = scene.env === "shed" || scene.env === "truck" || scene.env === "netpen";
          setPose("stand");
          await animate(heroY, [0, cramped ? -36 : -110, 0], { duration: dur(cramped ? 0.45 : 0.75), ease: "easeOut" });
          if (cramped) await shake();
          break;
        }
        case "dive":
          await animate(heroY, (spec.bottomY ?? 480) - spec.floorY - 40, { duration: dur(0.7), ease: "easeIn" });
          await shake();
          await animate(heroY, 0, { duration: dur(0.9), ease: "easeOut" });
          break;
        case "rest":
          setPose("rest");
          await sleep(400);
          break;
        case "turn":
          await walkTo(limitLeft, 360);
          await shake();
          setFacing(1);
          break;
      }
    },
    [walkTo, limitRight, limitLeft, spec, bump, heroX, heroY, shake, ring, scene.beyond, scene.env, reduced] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const stageId = assigned.stages.find((s) => s.slug === scene.stageSlug)?.id;

  async function tryAction(a: GameAction, i: number) {
    if (busy) return;
    setBusy(true);
    setOutcome(null);
    setShowAftermath(false);
    onEscapeAttempt();
    void apiExperienceEvent({ journeyPublicId, type: "ESCAPE_ATTEMPTED", lifeStageId: stageId, payload: { action: i, via: "button" } });
    await playMove(a.move);
    setOutcome(a.outcome);
    setTriedHere((n) => n + 1);
    setBusy(false);
  }

  async function sayWithVoice() {
    if (busy || !beat.voice) return;
    setBusy(true);
    await playMove("call");
    setVoiceDone(true);
    setBusy(false);
  }

  /** Free movement: tap the scene, or arrow keys. Walking into the barrier counts as trying. */
  const bumpedHere = useRef(false);
  const moveFree = useCallback(
    async (x: number, y?: number) => {
      if (busy || phase !== "play") return;
      setBusy(true);
      const wantsOut = spec.barrierX !== null && x > limitRight;
      const target = Math.max(limitLeft, Math.min(limitRight, x));
      if (spec.water && y !== undefined) {
        const minY = 160 - spec.floorY;
        const maxY = (spec.bottomY ?? 500) - 30 - spec.floorY;
        void animate(heroY, Math.max(minY, Math.min(maxY, y - spec.floorY)), { duration: dur(0.6), ease: "easeInOut" });
      }
      await walkTo(target);
      if (wantsOut) {
        await bump();
        setToast(spec.blocked);
        setTimeout(() => setToast(null), 1600);
        if (!bumpedHere.current) {
          bumpedHere.current = true;
          onEscapeAttempt();
          void apiExperienceEvent({ journeyPublicId, type: "ESCAPE_ATTEMPTED", lifeStageId: stageId, payload: { via: "tap" } });
        }
      }
      setBusy(false);
    },
    [busy, phase, spec, limitRight, limitLeft, walkTo, bump, heroY, onEscapeAttempt, journeyPublicId, stageId, reduced] // eslint-disable-line react-hooks/exhaustive-deps
  );
  useEffect(() => {
    bumpedHere.current = false;
  }, [sceneIdx]);

  function onStagePointer(e: React.PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg || scene.env === "womb") return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const p = pt.matrixTransform(ctm.inverse());
    void moveFree(p.x - cam.get(), p.y);
  }

  // ── Progression ─────────────────────────────────────────
  const canContinue =
    phase === "play" &&
    tw.done &&
    !busy &&
    (inActions ? triedHere > 0 : !beat.voice || voiceDone);

  function advance() {
    if (phase === "card") {
      setPhase("play");
      return;
    }
    if (phase === "ending") {
      if (endingIdx < game.ending.length - 1) setEndingIdx((i) => i + 1);
      else onDone();
      return;
    }
    if (!tw.done) {
      tw.finish();
      return;
    }
    if (busy) return;
    if (beat.voice && !voiceDone) return;
    if (!beatsDone) {
      setBeatIdx((i) => i + 1);
      return;
    }
    if (inActions && triedHere === 0) return;
    if (scene.aftermath && actions.length > 0 && !showAftermath) {
      setOutcome(null);
      setShowAftermath(true);
      return;
    }
    if (beat.cue === "leave") setPeople({ activist: false, consumer: false });
    if (sceneIdx < game.scenes.length - 1) setSceneIdx((i) => i + 1);
    else {
      setPhase("ending");
      setEndingIdx(0);
    }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (showSources) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        advance();
      } else if (e.key === "ArrowRight") void moveFree(heroX.get() + 120);
      else if (e.key === "ArrowLeft") void moveFree(heroX.get() - 120);
      else if (spec.water && e.key === "ArrowUp") void moveFree(heroX.get(), spec.floorY + heroY.get() - 80);
      else if (spec.water && e.key === "ArrowDown") void moveFree(heroX.get(), spec.floorY + heroY.get() + 80);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Ending: lines on black, one at a time.
  useEffect(() => {
    if (phase !== "ending") return;
    const t = setTimeout(() => {
      if (endingIdx < game.ending.length - 1) setEndingIdx((i) => i + 1);
    }, reduced ? 800 : 2600);
    return () => clearTimeout(t);
  }, [phase, endingIdx, game.ending.length, reduced]);

  const crowd = useMemo(
    () => (scene.crowd ? crowdPositions(scene.env, scene.crowd.count) : []),
    [scene.env, scene.crowd]
  );
  const stage = assigned.stages.find((s) => s.slug === scene.stageSlug);
  const heroKind: SpriteKind = scene.hero;
  const beyondX = spec.beyondX;
  const groundY = spec.floorY;

  return (
    <div className="fixed inset-0 z-40 flex select-none flex-col bg-[#07060c] text-void-50" role="application" aria-label={`Your life as a ${game.name.toLowerCase()}`}>
      {/* HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-5">
        <div className="flex items-center gap-3 rounded-2xl bg-black/40 px-3 py-2 backdrop-blur-md">
          <svg width={44} height={30} viewBox="-30 -36 60 40" aria-hidden>
            <Doodle kind={heroKind} size={50} />
          </svg>
          <div className="leading-tight">
            <p className="text-[10px] uppercase tracking-[0.25em] text-dawn-300/80">Me · {game.name}</p>
            <p className="font-serif text-lg text-void-50">{scene.time}</p>
          </div>
        </div>
        <div className="mt-3 hidden gap-1.5 sm:flex" aria-label={`Moment ${sceneIdx + 1} of ${game.scenes.length}`}>
          {game.scenes.map((s, i) => (
            <span
              key={s.id}
              className={cn(
                "h-1.5 rounded-full transition-all duration-500",
                i < sceneIdx ? "w-4 bg-dawn-300/70" : i === sceneIdx ? "w-8 bg-dawn-300" : "w-4 bg-white/15"
              )}
            />
          ))}
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          {scene.hard && (
            <span className="rounded-full bg-black/40 px-3 py-1.5 text-[11px] text-void-300 backdrop-blur-md">
              Hard moment · nothing graphic
            </span>
          )}
          {stage && stage.sources.length > 0 && (
            <button
              type="button"
              onClick={() => setShowSources(true)}
              className="rounded-full bg-black/40 px-3 py-1.5 text-[11px] text-void-300 backdrop-blur-md hover:text-void-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dawn-300"
            >
              Is this real?
            </button>
          )}
        </div>
      </div>

      {/* Stage */}
      <div ref={stageRef} className="relative min-h-0 flex-1 overflow-hidden">
        <motion.div className="absolute inset-0" style={{ x: shakeX }}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${viewW} ${H}`}
            preserveAspectRatio="xMidYMid slice"
            className={cn("absolute inset-0 h-full w-full", scene.env !== "womb" && "cursor-pointer")}
            onPointerDown={onStagePointer}
            aria-hidden
          >
            <SpriteDefs />
            <motion.g style={{ x: cam }}>
              <g className={cn(scene.env === "truck" && !reduced && "animate-[truck_0.35s_ease-in-out_infinite]")}>
                <Backdrop env={scene.env} still={reduced} />

                {/* Someone beyond the barrier */}
                {scene.beyond && (
                  <g transform={`translate(${beyondX} ${groundY})`}>
                    <Sprite kind={scene.beyond.kind} size={HERO_SIZE * (scene.beyond.scale ?? 1)} flip color="#d1cde0" opacity={0.55} />
                    <AnimatePresence>
                      {rings
                        .filter((r) => r.who === "beyond")
                        .map((r) => (
                          <motion.circle
                            key={r.id}
                            cx={-40}
                            cy={-90}
                            fill="none"
                            stroke="#d1cde0"
                            strokeWidth={2}
                            initial={{ r: 6, opacity: 0.9 }}
                            animate={{ r: 90, opacity: 0 }}
                            transition={{ duration: 1.6, ease: "easeOut" }}
                          />
                        ))}
                    </AnimatePresence>
                  </g>
                )}

                {/* Crowd */}
                {scene.crowd &&
                  crowd.map((p, i) => (
                    <g key={i} transform={`translate(${p.x} ${p.y})`}>
                      <g>
                        {!reduced && (
                          <animateTransform
                            attributeName="transform"
                            type="translate"
                            values={spec.water ? `0 0; ${rand(i, 3) * 60 - 30} ${rand(i, 5) * 16 - 8}; 0 0` : `0 0; 0 -2; 0 0`}
                            dur={`${spec.water ? 4 + rand(i, 2) * 4 : 1.6 + rand(i, 4)}s`}
                            repeatCount="indefinite"
                          />
                        )}
                        <Sprite kind={scene.crowd!.kind} size={HERO_SIZE * 0.9 * p.scale} color="#a9a2c4" opacity={p.dim} flip={spec.water && rand(i, 8) > 0.5} />
                      </g>
                    </g>
                  ))}

                <Barrier env={scene.env} flash={flash} />

                {/* People at the fence */}
                <AnimatePresence>
                  {people.activist && (
                    <motion.g
                      key="activist"
                      initial={{ x: 1100, opacity: 0 }}
                      animate={{ x: 640, opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: dur(2.2), ease: "easeOut" }}
                    >
                      <g transform={`translate(0 ${groundY})`}>
                        <Sprite kind="person" size={70} flip color="#9bb8a8" strokeWidth={2.6} />
                        {speaking === "activist" && <SpeakingDots x={0} y={-180} color="#9bb8a8" />}
                        {propOn && scene.encounter?.activist.prop === "water" && <WaterPour still={reduced} />}
                        {propOn && scene.encounter?.activist.prop === "phone" && (
                          <rect x={-46} y={-118} width={14} height={22} rx={3} fill="#f4f3f7" opacity={0.9}>
                            {!reduced && <animate attributeName="opacity" values="0.6;1;0.6" dur="1.2s" repeatCount="indefinite" />}
                          </rect>
                        )}
                      </g>
                    </motion.g>
                  )}
                  {people.consumer && (
                    <motion.g
                      key="consumer"
                      initial={{ x: 1150, opacity: 0 }}
                      animate={{ x: 830, opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: dur(2), ease: "easeOut" }}
                    >
                      <g transform={`translate(0 ${groundY})`}>
                        <Sprite kind="person" size={70} flip color="#a9a2c4" strokeWidth={2.6} />
                        <rect x={-38} y={-100} width={16} height={18} rx={3} fill="#df9b4c" opacity={0.85} />
                        {speaking === "consumer" && <SpeakingDots x={0} y={-180} color="#d1cde0" />}
                      </g>
                    </motion.g>
                  )}
                </AnimatePresence>

                {/* Me */}
                <motion.g style={{ x: heroX, y: heroY }}>
                  <g transform={`translate(0 ${groundY})`}>
                    <ellipse cx={0} cy={4} rx={heroHalf * 0.8} ry={8} fill="#000" opacity={spec.water ? 0 : 0.35} />
                    <motion.g
                      animate={
                        pose === "rest"
                          ? { scaleY: 0.62, y: 8 }
                          : reduced
                            ? { scaleY: 1, y: 0 }
                            : { scaleY: [1, 1.025, 1], y: spec.water ? [0, -6, 0] : 0 }
                      }
                      transition={pose === "rest" || reduced ? { duration: 0.5 } : { duration: spec.water ? 2.4 : 2, repeat: Infinity, ease: "easeInOut" }}
                      style={{ originY: 1 }}
                    >
                      <Doodle kind={heroKind} size={HERO_SIZE * heroScale} flip={facing === -1} />
                    </motion.g>
                    <AnimatePresence>
                      {rings
                        .filter((r) => r.who === "hero")
                        .map((r) => (
                          <motion.circle
                            key={r.id}
                            cx={heroHalf * 0.7 * facing}
                            cy={-HERO_SIZE * heroScale * 0.45}
                            fill="none"
                            stroke={HERO_COLOR}
                            strokeWidth={2.5}
                            initial={{ r: 8, opacity: 1 }}
                            animate={{ r: 150, opacity: 0 }}
                            transition={{ duration: 1.6, ease: "easeOut" }}
                          />
                        ))}
                    </AnimatePresence>
                  </g>
                </motion.g>
              </g>
            </motion.g>
          </svg>
        </motion.div>

        {/* Vignette */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.75)_100%)]" />

        {/* Bump toast */}
        <AnimatePresence>
          {toast && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute left-1/2 top-[22%] -translate-x-1/2 rounded-full bg-black/60 px-4 py-2 font-serif text-lg italic text-dawn-100 backdrop-blur"
            >
              {toast}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Chapter card */}
        <AnimatePresence>
          {phase === "card" && (
            <motion.button
              type="button"
              key={`card-${sceneIdx}`}
              onClick={advance}
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: dur(0.8) }}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#07060c]"
            >
              <motion.span
                initial={{ opacity: 0, letterSpacing: "0.6em" }}
                animate={{ opacity: 1, letterSpacing: "0.3em" }}
                transition={{ duration: dur(1.2) }}
                className="text-xs uppercase text-dawn-300/80"
              >
                {sceneIdx === 0 ? game.name : `${sceneIdx + 1} / ${game.scenes.length}`}
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: dur(1), delay: dur(0.2) }}
                className="mt-3 font-serif text-5xl text-void-50 sm:text-7xl"
              >
                {scene.time}
              </motion.span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Ending on black */}
        <AnimatePresence>
          {phase === "ending" && (
            <motion.div
              key="ending"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: dur(1.6) }}
              className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-black px-6 text-center"
              onClick={advance}
            >
              {game.ending.slice(0, endingIdx + 1).map((line, i) => (
                <motion.p
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: dur(1.4) }}
                  className={cn("font-serif text-void-50", i === 0 ? "text-3xl sm:text-5xl" : "text-xl text-void-300 sm:text-2xl")}
                >
                  {line}
                </motion.p>
              ))}
              {endingIdx === game.ending.length - 1 && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: dur(1.8), duration: dur(1) }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDone();
                  }}
                  className="mt-10 rounded-full border border-white/20 px-8 py-3 text-sm uppercase tracking-[0.25em] text-void-200 hover:border-white/50 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dawn-300"
                >
                  Wake up
                </motion.button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Dialogue */}
      {phase === "play" && (
        <div className="relative z-20 border-t border-white/5 bg-gradient-to-b from-[#0d0b16] to-[#07060c] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-8">
          <div className="mx-auto max-w-3xl">
            <div className="min-h-[4.5rem] cursor-pointer" onClick={advance} role="button" tabIndex={-1} aria-live="polite">
              {beat.speaker !== "me" && !showAftermath && !outcome && (
                <p className={cn("mb-1 text-[11px] uppercase tracking-[0.25em]", beat.speaker === "activist" ? "text-earth-vegan-light" : "text-void-400")}>
                  {beat.speaker === "activist" ? "At the fence" : "Passing by"}
                </p>
              )}
              <p
                className={cn(
                  "font-serif text-xl leading-snug sm:text-2xl",
                  outcome || showAftermath ? "italic text-dawn-100" : beat.speaker === "me" ? "text-void-50" : "text-void-200"
                )}
              >
                {tw.shown}
                {!tw.done && <span className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-dawn-300 align-middle" />}
              </p>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {beat.voice && !voiceDone && tw.done && (
                <ActionButton icon={MOVE_ICON.call} label={beat.voice.label} disabled={busy} onClick={() => void sayWithVoice()} primary />
              )}
              {inActions &&
                !showAftermath &&
                actions.map((a, i) => (
                  <ActionButton key={a.label} icon={MOVE_ICON[a.move]} label={a.label} disabled={busy || !tw.done} onClick={() => void tryAction(a, i)} />
                ))}
              <div className="ml-auto flex items-center gap-3">
                {inActions && triedHere === 0 && tw.done && (
                  <span className="hidden text-xs text-void-500 sm:inline">Try something. Or tap the scene to move.</span>
                )}
                <button
                  type="button"
                  onClick={advance}
                  disabled={!canContinue}
                  className={cn(
                    "rounded-full px-6 py-2.5 text-sm font-medium transition-all",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dawn-300",
                    canContinue ? "bg-dawn-500 text-void-950 hover:bg-dawn-400" : "bg-white/5 text-void-500"
                  )}
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sources sheet */}
      <AnimatePresence>
        {showSources && stage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
            onClick={() => setShowSources(false)}
          >
            <motion.div
              initial={{ y: 30 }}
              animate={{ y: 0 }}
              className="max-h-[70cqh] w-full max-w-lg overflow-y-auto rounded-3xl border border-white/10 bg-void-900 p-6"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-label="Sources"
            >
              <p className="text-xs uppercase tracking-[0.25em] text-dawn-300/80">Where this comes from</p>
              <ul className="mt-4 space-y-3 text-sm">
                {stage.sources.map((src) => (
                  <li key={src.id} className="text-void-300">
                    <span className="text-void-100">{src.title}</span>
                    {src.publisher && <span className="text-void-400"> — {src.publisher}</span>}
                    {src.url && (
                      <a href={src.url} target="_blank" rel="noopener noreferrer" className="ml-1 text-dawn-300 hover:underline">
                        link
                      </a>
                    )}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setShowSources(false)}
                className="mt-6 rounded-full bg-white/10 px-5 py-2 text-sm text-void-100 hover:bg-white/15"
              >
                Back to my life
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ActionButton({
  icon,
  label,
  onClick,
  disabled,
  primary,
}: {
  icon: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dawn-300 disabled:opacity-40",
        primary
          ? "border-dawn-400/60 bg-dawn-500/15 text-dawn-100 hover:bg-dawn-500/25"
          : "border-white/15 bg-white/[0.04] text-void-100 hover:border-dawn-400/50 hover:bg-dawn-500/10"
      )}
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 text-xs text-dawn-200 group-hover:bg-dawn-500/30">
        {icon}
      </span>
      {label}
    </motion.button>
  );
}

function SpeakingDots({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-26} y={-16} width={52} height={28} rx={14} fill="#0c0a14" stroke={color} strokeWidth={1.5} opacity={0.9} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={-12 + i * 12} cy={-2} r={3} fill={color}>
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.2s" begin={`${i * 0.2}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </g>
  );
}

function WaterPour({ still }: { still: boolean }) {
  return (
    <g>
      <rect x={-52} y={-112} width={12} height={22} rx={3} fill="#a9c4d8" opacity={0.9} transform="rotate(-50 -46 -101)" />
      {Array.from({ length: 6 }, (_, i) => (
        <line key={i} x1={-70 - i * 4} y1={-96} x2={-70 - i * 4} y2={-86} stroke="#a9c4d8" strokeWidth={2} strokeLinecap="round">
          {!still && (
            <animateTransform attributeName="transform" type="translate" values="0 0; -10 60" dur="0.7s" begin={`${i * 0.12}s`} repeatCount="indefinite" />
          )}
          {!still && <animate attributeName="opacity" values="1;0" dur="0.7s" begin={`${i * 0.12}s`} repeatCount="indefinite" />}
        </line>
      ))}
    </g>
  );
}


