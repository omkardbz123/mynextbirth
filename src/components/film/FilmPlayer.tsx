"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue } from "framer-motion";
import type { AssignedLife } from "@/lib/client-api";
import { apiExperienceEvent, apiOpenStage } from "@/lib/client-api";
import { clipUrl, stepsFor, type Film, type FilmClip } from "@/content/film";
import type { FilmGame } from "@/content/film/types";
import { PlaceholderScene } from "./PlaceholderScene";
import { CageGame, CrowdGame, WalkGame, type Camera } from "./games";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/sfx";
import { playNarration, setNarrationMuted, stopNarration } from "@/lib/narration";

type Props = {
  film: Film;
  journeyPublicId: string;
  assigned: AssignedLife;
  showEncounter: boolean;
  onEscapeAttempt: () => void;
  onEncounterViewed: () => void;
  onDone: () => void;
};

const SPEEDS = [1, 1.5, 2] as const;
type Speed = (typeof SPEEDS)[number];

/** Playback speed, remembered between visits. */
function useSpeed(): [Speed, () => void] {
  const [speed, setSpeed] = useState<Speed>(1);
  useEffect(() => {
    const saved = Number(window.localStorage.getItem("film-speed"));
    if ((SPEEDS as readonly number[]).includes(saved)) setSpeed(saved as Speed);
  }, []);
  const cycle = useCallback(() => {
    setSpeed((s) => {
      const next = SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length]!;
      window.localStorage.setItem("film-speed", String(next));
      return next;
    });
  }, []);
  return [speed, cycle];
}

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

/** `?film=fast` shortens placeholders and idle waits (tests, quick previews). */
function useTimings() {
  return useMemo(() => {
    const fast = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("film") === "fast";
    return { placeholderMs: fast ? 900 : 4500, idleMs: fast ? 900 : 5000, chapterMs: fast ? 400 : 1500 };
  }, []);
}

/**
 * Plays a life as an interactive film: clips back to back with captions; at games
 * the picture slows and freezes into a short first-person game the viewer plays. Missing clips play a
 * placeholder scene, so the film runs before every clip has been generated.
 */
export function FilmPlayer({ film, journeyPublicId, assigned, showEncounter, onEscapeAttempt, onEncounterViewed, onDone }: Props) {
  const reduced = useReducedMotion();
  const timings = useTimings();
  const [speed, cycleSpeed] = useSpeed();
  const steps = useMemo(() => stepsFor(film, showEncounter), [film, showEncounter]);
  const clips = useMemo(() => steps.filter((s): s is FilmClip => s.kind === "clip"), [steps]);

  const [available, setAvailable] = useState<Record<string, boolean> | null>(null);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"film" | "ending">("film");
  const [muted, setMuted] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [chapter, setChapter] = useState<string | null>(null);
  const [chapterShown, setChapterShown] = useState<string | null>(null);
  const [endingIdx, setEndingIdx] = useState(0);
  const [stills, setStills] = useState<Record<string, string>>({});
  const [waking, setWaking] = useState(false);
  // Into the film with a breath of air.
  useEffect(() => {
    sfx.whoosh();
    // Music steps back while the film plays, so the narration sits on top.
    window.dispatchEvent(new CustomEvent("mnb-duck", { detail: true }));
    return () => {
      stopNarration();
      window.dispatchEvent(new CustomEvent("mnb-duck", { detail: false }));
    };
  }, []);

  // The bird speaks each clip's line, half a second in.
  useEffect(() => {
    if (!available || phase !== "film" || step.kind !== "clip") return;
    playNarration(step.id, { delay: (i === 0 ? 2400 : 500) / speed, rate: speed, muted });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per clip
  }, [i, available, phase]);
  useEffect(() => setNarrationMuted(muted), [muted]);

  // Ending lines on black are spoken too.
  useEffect(() => {
    if (phase === "ending") playNarration(`end${endingIdx + 1}`, { delay: 300, muted });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, endingIdx]);
  const shakeX = useMotionValue(0);
  const camY = useMotionValue(0);
  const camScale = useMotionValue(1);
  const camRotate = useMotionValue(0);
  const camera: Camera = useMemo(
    () => ({ x: shakeX, y: camY, scale: camScale, rotate: camRotate }),
    [shakeX, camY, camScale, camRotate]
  );

  // Which clips exist? Anything missing plays a placeholder.
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/film/${film.folder}`)
      .then((r) => (r.ok ? r.json() : { clips: [] }))
      .catch(() => ({ clips: [] }))
      .then((d: { clips?: string[]; stills?: Record<string, string> }) => {
        if (cancelled) return;
        const have = new Set(d.clips ?? []);
        setStills(d.stills ?? {});
        setAvailable(Object.fromEntries(clips.map((c) => [c.id, have.has(c.id)])));
      });
    return () => {
      cancelled = true;
    };
  }, [clips, film]);

  const step = steps[i]!;
  const prevClip = (step.kind === "clip" ? step : steps[i - 1]) as FilmClip;
  // A game uses its own first-person backdrop until the clip before it has real footage.
  const visual: FilmClip =
    step.kind === "game" && step.backdrop && available && !available[prevClip.id] && !stills[prevClip.id]
      ? { ...prevClip, placeholder: step.backdrop }
      : prevClip;
  const game = step.kind === "game" ? (step as FilmGame) : null;
  const nextIsGame = steps[i + 1]?.kind === "game";
  const nextClip = steps.slice(i + 1).find((s): s is FilmClip => s.kind === "clip");

  const advance = useCallback(() => {
    if (i + 1 < steps.length) setI(i + 1);
    else setPhase("ending");
  }, [i, steps.length]);

  // Analytics: stage opened, encounter seen.
  const openedStages = useRef(new Set<string>());
  const encounterSent = useRef(false);
  useEffect(() => {
    if (!available || phase !== "film") return;
    const stage = assigned.stages.find((s) => s.slug === visual.stageSlug);
    if (stage && !openedStages.current.has(stage.id)) {
      openedStages.current.add(stage.id);
      void apiOpenStage(journeyPublicId, stage.id).catch(() => {});
    }
    if (step.kind === "clip" && step.encounter && !encounterSent.current) {
      encounterSent.current = true;
      onEncounterViewed();
      void apiExperienceEvent({ journeyPublicId, type: "ENCOUNTER_VIEWED", lifeStageId: stage?.id });
    }
    if (step.kind === "clip" && step.chapter) {
      setChapter(step.chapter);
      setChapterShown(step.chapter);
      const t = setTimeout(() => setChapterShown(null), timings.chapterMs / speed);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per step
  }, [i, available, phase]);


  const gameIndex = game ? steps.filter((s) => s.kind === "game").indexOf(game) : -1;
  function finishGame(inputs: number) {
    if (inputs > 0) {
      onEscapeAttempt();
      const stage = assigned.stages.find((s) => s.slug === game?.stageSlug);
      void apiExperienceEvent({
        journeyPublicId,
        type: "ESCAPE_ATTEMPTED",
        lifeStageId: stage?.id,
        payload: { action: gameIndex, via: "tap" },
      });
    }
    // Camera back to rest for the next clip.
    void animate(shakeX, 0, { duration: 0.6 });
    void animate(camY, 0, { duration: 0.6 });
    void animate(camScale, 1, { duration: 0.6 });
    void animate(camRotate, 0, { duration: 0.6 });
    advance();
  }

  // Ending lines on black, one at a time.
  useEffect(() => {
    if (phase !== "ending" || endingIdx >= film.ending.length - 1) return;
    const t = setTimeout(() => setEndingIdx((n) => n + 1), (reduced ? 900 : 2600) / speed);
    return () => clearTimeout(t);
  }, [phase, endingIdx, film.ending.length, reduced, speed]);

  const caption = step.kind === "clip" ? step.caption : null;
  // Colour drains out of the picture as the life goes on.
  const drain = steps.length > 1 ? i / (steps.length - 1) : 0;
  const chip =
    "rounded-full border border-[#f4ecdd]/35 bg-[#171513] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#e6dfd1] transition-colors hover:border-[#f4ecdd] focus-visible:outline-none";

  return (
    <div className="fixed inset-0 z-40 select-none overflow-hidden bg-black text-void-50" role="region" aria-label={`Your life as a ${film.name.toLowerCase()}`}>
      {!available ? (
        <div className="flex h-full flex-col items-center justify-center gap-4">
          <motion.div
            className="h-14 w-14 rounded-full border-2 border-[#f4ecdd] bg-[#de8c32]"
            animate={{ scale: [1, 0.15, 1] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          />
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#b2aa9d]">Opening my eyes</p>
        </div>
      ) : (
        <>
          <motion.div
            className="absolute inset-0 transition-[filter] duration-[2500ms]"
            style={{ x: shakeX, y: camY, scale: camScale, rotate: camRotate, filter: reduced ? undefined : `saturate(${(1 - drain * 0.85).toFixed(2)}) contrast(${(1 + drain * 0.08).toFixed(2)})` }}
          >
            <AnimatePresence initial={false}>
              <motion.div
                key={visual.id}
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.6 }}
              >
                <ClipView
                  film={film}
                  clip={visual}
                  available={Boolean(available[visual.id])}
                  still={stills[visual.id] ? `/film/${film.folder}/${stills[visual.id]}` : null}
                  frozen={Boolean(game) || phase === "ending"}
                  slowEnd={nextIsGame}
                  muted={muted}
                  reduced={reduced}
                  placeholderMs={timings.placeholderMs / speed}
                  speed={speed}
                  onAutoplayBlocked={() => {
                    setMuted(true);
                    setSoundBlocked(true);
                  }}
                  onEnded={() => step.kind === "clip" && phase === "film" && advance()}
                />
              </motion.div>
            </AnimatePresence>
          </motion.div>

          {/* Preload the next clip */}
          {nextClip && available[nextClip.id] && (
            <video key={`pre-${nextClip.id}`} src={clipUrl(film, nextClip)} preload="auto" muted playsInline className="hidden" aria-hidden />
          )}

          {/* Letterbox shading so captions read on any frame */}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.55)_0%,transparent_18%,transparent_62%,rgba(0,0,0,0.8)_100%)]" />
          <AnimatePresence>
            {game && (
              <motion.div
                key="dim"
                className="pointer-events-none absolute inset-0 bg-black"
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.2 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8 }}
              />
            )}
          </AnimatePresence>

          {/* HUD */}
          <div className="absolute inset-x-0 top-0 z-30 flex items-start justify-between px-[max(1rem,env(safe-area-inset-left))] py-3 sm:p-6">
            <div className="flex items-center gap-3 leading-tight">
              <span className="label-type -rotate-2 bg-[#de8c32] px-2.5 py-1 text-[#171513]">Me · {film.name}</span>
              {chapter && <p className="font-serif text-lg text-[#f4ecdd]">{chapter}</p>}
            </div>
            <div className="flex items-center gap-2">
              {visual.hard && phase === "film" && (
                <span className="hidden rounded-full bg-[#8c2f24] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#f4ecdd] sm:inline">
                  Hard moment
                </span>
              )}
              <button type="button" onClick={cycleSpeed} aria-label={`Playback speed ${speed}×. Change speed`} className={cn(chip, "tabular-nums")}>
                {speed}×
              </button>
              <button
                type="button"
                onClick={() => {
                  setMuted((m) => !m);
                  setSoundBlocked(false);
                }}
                className={cn(chip, soundBlocked && "border-[#171513] bg-[#de8c32] text-[#171513]")}
              >
                {soundBlocked ? "Tap for sound" : muted ? "Sound off" : "Sound on"}
              </button>
            </div>
          </div>

          {/* Chapter title */}
          <AnimatePresence>
            {chapterShown && (
              <motion.p
                key={chapterShown}
                initial={{ opacity: 0, letterSpacing: "0.5em" }}
                animate={{ opacity: 1, letterSpacing: "0.2em" }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 1.2 }}
                className="pointer-events-none absolute inset-x-0 top-[36%] text-center font-serif text-[clamp(2.5rem,14vh,6rem)] uppercase text-[#f4ecdd] [text-shadow:0.05em_0.04em_0_rgb(222_140_50/0.7)]"
              >
                {chapterShown}
              </motion.p>
            )}
          </AnimatePresence>

          {/* Caption */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
            <AnimatePresence mode="wait">
              {caption && phase === "film" && (
                <motion.p
                  key={`${step.kind === "clip" ? step.id : ""}-${caption}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.6 / speed, delay: reduced ? 0 : 0.3 / speed }}
                  className="mx-auto max-w-3xl font-serif text-[clamp(1.05rem,4.6vh,1.9rem)] leading-[1.6]"
                  aria-live="polite"
                >
                  {/* A printed paper subtitle strip */}
                  <span className="bg-[#f4ecdd] px-3 py-1 text-[#1f2340] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">
                    {caption}
                  </span>
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          {/* Game */}
          {game && phase === "film" && (
            <div key={game.id} className="absolute inset-0 z-20">
              {game.game === "walk" && <WalkGame camera={camera} reduced={reduced} idleMs={timings.idleMs} onDone={finishGame} />}
              {game.game === "crowd" && <CrowdGame camera={camera} reduced={reduced} idleMs={timings.idleMs} onDone={finishGame} />}
              {game.game === "cage" && <CageGame camera={camera} reduced={reduced} idleMs={timings.idleMs} onDone={finishGame} />}
            </div>
          )}

          {/* Into the film: the eyes open (twice, like waking). */}
          {!reduced && (
            <>
              <motion.div
                aria-hidden
                className="pointer-events-none absolute inset-x-[-10%] top-0 z-30 h-[52%] rounded-b-[50%] bg-black"
                initial={{ y: "0%" }}
                animate={{ y: ["0%", "-55%", "-20%", "-110%"] }}
                transition={{ duration: 2.4, times: [0, 0.35, 0.55, 1], ease: "easeInOut" }}
              />
              <motion.div
                aria-hidden
                className="pointer-events-none absolute inset-x-[-10%] bottom-0 z-30 h-[52%] rounded-t-[50%] bg-black"
                initial={{ y: "0%" }}
                animate={{ y: ["0%", "55%", "20%", "110%"] }}
                transition={{ duration: 2.4, times: [0, 0.35, 0.55, 1], ease: "easeInOut" }}
              />
            </>
          )}

          {/* Out of the film: paper floods back in from the button */}
          <AnimatePresence>
            {waking && (
              <motion.div
                key="wake"
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-[62%] z-50 h-[10vmax] w-[10vmax] rounded-full"
                // A ring of light that opens onto the page behind, in that page's own colour.
                style={{ x: "-50%", y: "-50%", background: "rgb(var(--void-950))", boxShadow: "0 0 0 1.2vmax #ffc82e" }}
                initial={{ scale: 0 }}
                animate={{ scale: 16 }}
                transition={{ duration: 1.1, ease: [0.7, 0, 0.3, 1] }}
                onAnimationComplete={onDone}
              />
            )}
          </AnimatePresence>

          {/* Ending */}
          <AnimatePresence>
            {phase === "ending" && (
              <motion.div
                key="ending"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: reduced ? 0 : 1.8 }}
                className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-black px-6 text-center"
              >
                {film.ending.slice(0, endingIdx + 1).map((line, n) => (
                  <motion.p
                    key={n}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 1.4 }}
                    className={cn("font-serif", n === 0 ? "text-[clamp(1.75rem,8vh,3rem)] text-[#f4ecdd]" : "text-[clamp(1.1rem,4.5vh,1.6rem)] text-[#b2aa9d]")}
                  >
                    {line}
                  </motion.p>
                ))}
                {endingIdx === film.ending.length - 1 && (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: reduced ? 0 : 2, duration: 1 }}
                    onClick={() => (reduced ? onDone() : setWaking(true))}
                    disabled={waking}
                    className="mt-8 rounded-full border-2 border-[#171513] bg-[#ffc82e] px-8 py-3 font-mono text-sm font-bold uppercase tracking-[0.25em] text-[#171513] shadow-[4px_4px_0_0_#f4ecdd] transition-transform hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none"
                  >
                    Wake up
                  </motion.button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}

/** One clip: the video if it exists, otherwise a placeholder scene with a slow push-in. */
function ClipView({
  film,
  clip,
  available,
  still,
  frozen,
  slowEnd,
  muted,
  reduced,
  placeholderMs,
  speed,
  onAutoplayBlocked,
  onEnded,
}: {
  film: Film;
  clip: FilmClip;
  available: boolean;
  /** Still image for this clip, used until the video exists. */
  still: string | null;
  frozen: boolean;
  slowEnd: boolean;
  muted: boolean;
  reduced: boolean;
  placeholderMs: number;
  speed: number;
  onAutoplayBlocked: () => void;
  onEnded: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const endedRef = useRef(onEnded);
  endedRef.current = onEnded;

  // Video: try with sound; if the browser refuses, play muted and offer sound.
  useEffect(() => {
    const v = ref.current;
    if (!available || !v) return;
    // The clips' own sound is never used: the film is carried by narration, music and effects.
    v.muted = true;
    v.playbackRate = speed;
    v.play().catch(() => {
      onAutoplayBlocked();
      v.muted = true;
      void v.play().catch(() => {});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start once per clip
  }, [available, clip.id]);

  const slowed = useRef(false);
  useEffect(() => {
    if (ref.current && !slowed.current) ref.current.playbackRate = speed;
  }, [speed]);

  // Placeholder: a timer stands in for the clip's length.
  useEffect(() => {
    if (available || frozen) return;
    const t = setTimeout(() => endedRef.current(), placeholderMs);
    return () => clearTimeout(t);
  }, [available, frozen, placeholderMs, clip.id]);

  // Before a game: the last moments slow down, then the frame holds and drifts in.
  const zoom = reduced ? {} : frozen ? { scale: 1.1 } : { scale: available ? 1.02 : 1.07 };
  const zoomTransition = { duration: frozen ? 7 : available ? 8 / speed : placeholderMs / 1000, ease: "linear" as const };

  if (available) {
    return (
      <motion.div className="absolute inset-0" initial={{ scale: 1 }} animate={zoom} transition={zoomTransition}>
        <video
          ref={ref}
          src={clipUrl(film, clip)}
          muted
          playsInline
          preload="auto"
          className="h-full w-full object-cover"
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (slowEnd && !slowed.current && v.duration && v.duration - v.currentTime < 1.4 * speed) {
              slowed.current = true;
              v.playbackRate = 0.35;
            }
          }}
          onEnded={() => endedRef.current()}
          onError={() => endedRef.current()}
        />
      </motion.div>
    );
  }

  return (
    <motion.div className="absolute inset-0" initial={{ scale: 1 }} animate={zoom} transition={zoomTransition}>
      {still ? (
        // eslint-disable-next-line @next/next/no-img-element -- full-bleed still, no optimisation needed
        <img src={still} alt="" className="h-full w-full object-cover" />
      ) : (
        <PlaceholderScene clip={clip} still={reduced} />
      )}
      <p className="absolute left-1/2 top-5 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-void-400">
        {still ? "Still" : "Placeholder"} · clip {clip.id}
      </p>
    </motion.div>
  );
}
