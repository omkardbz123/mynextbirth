"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PaperSky, type Mood } from "@/components/atmosphere/PaperSky";
import { UnbornOrbit } from "./UnbornOrbit";
import { enterLandscape } from "@/lib/landscape";
import { motion } from "framer-motion";
import { EarthChoiceCard } from "./EarthChoiceCard";
import { SpeciesReveal } from "./SpeciesReveal";
import { LifeGame } from "@/components/game/LifeGame";
import { FilmPlayer } from "@/components/film/FilmPlayer";
import { filmForLife } from "@/content/film";
import { ResultsView } from "./ResultsView";
import {
  apiAssignLife,
  apiChooseEarth,
  apiStartJourney,
  clearJourneyId,
  loadJourneyId,
  parseRefFromSearch,
  parseUtmFromSearch,
  persistJourneyId,
  type AssignedLife,
  type CommitResult,
  type LifestyleAnswersDto,
} from "@/lib/client-api";
import { ImpactAdjust } from "@/components/impact/ImpactAdjust";
import { getVariant } from "@/content/experiments";
import type { Consumption } from "@/lib/impact";
import { LifestyleQuiz } from "./LifestyleQuiz";
import { EARTH_DESCRIPTIONS, EARTH_LABELS } from "@/lib/content-types";
import { deviceClassFromWidth } from "@/lib/utils";
import type { EarthType } from "@prisma/client";
import type { LifestyleAnswers } from "@/lib/lifestyle";

type Phase =
  | "intro"
  | "choice"
  | "lifestyle"
  | "reveal"
  | "life"
  | "impact"
  | "results";

/** Incomplete journey that can be resumed after a refresh — never auto-applied on launch. */
type ResumableJourney = {
  publicId: string;
  initialEarth: EarthType | null;
  assigned: AssignedLife | null;
  hasLifestyle: boolean;
  lifestyle: LifestyleAnswers | null;
  contentVariant: string | null;
  startedAt: number;
};

export function JourneyExperience() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [publicId, setPublicId] = useState<string | null>(null);
  const [assigned, setAssigned] = useState<AssignedLife | null>(null);
  const [initialEarth, setInitialEarth] = useState<EarthType | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumable, setResumable] = useState<ResumableJourney | null>(null);
  const [lifestyle, setLifestyle] = useState<LifestyleAnswers | null>(null);
  const [contentVariant, setContentVariant] = useState<string | null>(null);
  const [, setEscapeAttempts] = useState(0);
  const [, setEncounterSeen] = useState(false);
  const [commit, setCommit] = useState<{ result: CommitResult; committed: Consumption } | null>(null);
  const [checkingResume, setCheckingResume] = useState(true);
  const choiceStarted = useRef<number | null>(null);
  const journeyStartedAt = useRef<number>(Date.now());

  // Detect an incomplete journey for optional resume — always land on intro first.
  // Do not auto-jump past the opening scene (that felt like a broken launch).
  useEffect(() => {
    let cancelled = false;
    const id = loadJourneyId();
    if (!id) {
      setCheckingResume(false);
      return;
    }
    void (async () => {
      try {
        const res = await fetch(`/api/journey/${id}`);
        if (cancelled) return;
        if (!res.ok) {
          clearJourneyId();
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        if (data.hasCommitment) {
          // Finished journeys should not block a fresh start.
          clearJourneyId();
          return;
        }
        setResumable({
          publicId: data.publicId as string,
          initialEarth: (data.initialEarth as EarthType | null) ?? null,
          assigned: (data.assigned as AssignedLife | null) ?? null,
          hasLifestyle: Boolean(data.lifestyleAnswers),
          lifestyle: (data.lifestyleAnswers as LifestyleAnswers | null) ?? null,
          contentVariant: (data.contentVariant as string | null) ?? null,
          startedAt: data.startedAt
            ? new Date(data.startedAt).getTime()
            : Date.now(),
        });
      } catch {
        /* ignore restore errors */
      } finally {
        if (!cancelled) setCheckingResume(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Each phase starts at the top of the page.
  useEffect(() => {
    document.getElementById("stage-scroll")?.scrollTo({ top: 0 });
  }, [phase]);

  // Colour follows the story: bright before birth, drained in the world as it is,
  // green in a world without farms, and back to paper when you wake up.
  const mood: Mood =
    phase === "reveal" || phase === "life"
      ? initialEarth === "VEGAN" && phase === "reveal"
        ? "bloom"
        : "dusk"
      : "dawn";
  useEffect(() => {
    document.documentElement.dataset.theme = mood;
    return () => {
      document.documentElement.dataset.theme = "dawn";
    };
  }, [mood]);

  const begin = useCallback(async () => {
    void enterLandscape();
    setLoading(true);
    setError(null);
    // Starting over abandons any previous incomplete journey in this browser.
    clearJourneyId();
    setResumable(null);
    setAssigned(null);
    setInitialEarth(null);
    setLifestyle(null);
    setCommit(null);
    setEscapeAttempts(0);
    setEncounterSeen(false);
    try {
      const utm =
        typeof window !== "undefined"
          ? parseUtmFromSearch(window.location.search)
          : {};
      const dnt =
        typeof navigator !== "undefined" &&
        // @ts-expect-error doNotTrack varies by browser
        (navigator.doNotTrack === "1" || window.doNotTrack === "1");

      const data = await apiStartJourney({
        referrer: typeof document !== "undefined" ? document.referrer || null : null,
        ...utm,
        dnt: Boolean(dnt),
        deviceClass:
          typeof window !== "undefined"
            ? deviceClassFromWidth(window.innerWidth)
            : null,
        ref:
          typeof window !== "undefined"
            ? parseRefFromSearch(window.location.search)
            : null,
      });
      setPublicId(data.publicId);
      setContentVariant(data.contentVariant);
      persistJourneyId(data.publicId);
      journeyStartedAt.current = Date.now();
      choiceStarted.current = Date.now();
      setPhase("choice");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the journey");
    } finally {
      setLoading(false);
    }
  }, []);

  const continueJourney = useCallback(() => {
    if (!resumable) return;
    void enterLandscape();
    setPublicId(resumable.publicId);
    setLifestyle(resumable.lifestyle);
    setContentVariant(resumable.contentVariant);
    journeyStartedAt.current = resumable.startedAt;
    choiceStarted.current = Date.now();
    setError(null);

    if (resumable.assigned && resumable.initialEarth) {
      // Skip the assignment reveal on resume — they already committed a species.
      setAssigned(resumable.assigned);
      setInitialEarth(resumable.initialEarth);
      setPhase("life");
    } else if (resumable.initialEarth) {
      setInitialEarth(resumable.initialEarth);
      if (resumable.hasLifestyle) {
        void (async () => {
          setLoading(true);
          try {
            const data = await apiAssignLife({
              journeyPublicId: resumable.publicId,
            });
            setAssigned(data.assigned);
            setPhase("reveal");
          } catch {
            setPhase("lifestyle");
          } finally {
            setLoading(false);
          }
        })();
      } else {
        setPhase("lifestyle");
      }
    } else {
      setPhase("choice");
    }
    setResumable(null);
  }, [resumable]);

  const selectEarth = useCallback(
    async (earth: EarthType) => {
      if (!publicId) return;
      setLoading(true);
      setError(null);
      try {
        const data = await apiChooseEarth({
          journeyPublicId: publicId,
          earth,
          timeToChooseMs: choiceStarted.current
            ? Date.now() - choiceStarted.current
            : undefined,
        });
        setInitialEarth(data.initialEarth as EarthType);

        if (data.needsLifestyle) {
          // Asked on both Earths so impact can be measured; only Existing Earth filters by it.
          setPhase("lifestyle");
          return;
        }

        const assignedData = await apiAssignLife({
          journeyPublicId: publicId,
        });
        setAssigned(assignedData.assigned);
        setPhase("reveal");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not save your choice");
      } finally {
        setLoading(false);
      }
    },
    [publicId]
  );

  const submitLifestyle = useCallback(
    async (answers: LifestyleAnswers) => {
      if (!publicId) return;
      setLoading(true);
      setError(null);
      try {
        const dto: LifestyleAnswersDto = answers;
        const data = await apiAssignLife({
          journeyPublicId: publicId,
          lifestyle: dto,
        });
        setLifestyle(answers);
        setAssigned(data.assigned);
        setInitialEarth((data.initialEarth as EarthType) ?? "EXISTING");
        setPhase("reveal");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not assign a life");
      } finally {
        setLoading(false);
      }
    },
    [publicId]
  );

  function restart() {
    clearJourneyId();
    setPublicId(null);
    setAssigned(null);
    setInitialEarth(null);
    setResumable(null);
    setLifestyle(null);
    setCommit(null);
    setEscapeAttempts(0);
    setEncounterSeen(false);
    setPhase("intro");
    setError(null);
  }

  return (
    <div className="relative min-h-[100cqh] overflow-x-hidden text-void-50">
      <PaperSky mood={mood} />

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-void-900 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>

      <header
        className={`absolute left-0 right-0 top-0 z-20 flex items-center justify-between px-[max(1rem,env(safe-area-inset-left))] py-3 sm:px-8 sm:py-5 ${phase === "life" ? "hidden" : ""}`}
      >
        <span className="flex items-center gap-2 font-serif text-lg text-void-50">
          <span className="inline-block h-3.5 w-3.5 rounded-full bg-riso-pink mix-blend-multiply" aria-hidden />
          <span className="-ml-3.5 mr-1 inline-block h-3.5 w-3.5 translate-x-1.5 rounded-full bg-riso-yellow mix-blend-multiply" aria-hidden />
          MyNextBirth
        </span>
        <nav className="label-type flex gap-5 text-void-300" aria-label="Secondary">
          <Link href="/about" className="rounded hover:text-void-50 hover:underline">
            About
          </Link>
          <Link href="/privacy" className="rounded hover:text-void-50 hover:underline">
            Privacy
          </Link>
        </nav>
      </header>

      <main
        id="main"
        className="relative z-10 flex min-h-[100cqh] flex-col justify-center px-[max(0px,env(safe-area-inset-left))] py-14 sm:py-20"
      >
        {phase === "intro" && (
          <div className="mx-auto grid w-full max-w-6xl grid-cols-[1.15fr_1fr] items-center gap-4 px-6 sm:gap-10 sm:px-10">
            <div className="space-y-[3cqh]">
              <motion.p
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                className="label-type inline-block -rotate-2 bg-riso-yellow px-3 py-1 text-ink"
              >
                Before you were born
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.2, delay: 0.2 }}
                className="riso-title font-serif text-[clamp(2rem,9.5cqh,5.25rem)] leading-[1.02] text-void-50"
              >
                Your next life is about to begin.
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.9, duration: 1 }}
                className="max-w-md text-[clamp(1rem,3.2cqh,1.3rem)] leading-snug text-void-200"
              >
                You get to choose the world you&apos;re born into. Not what you&apos;re born as.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.4, duration: 0.8 }}
                className="flex flex-wrap items-center gap-x-5 gap-y-3"
              >
                <button
                  type="button"
                  onClick={() => void begin()}
                  disabled={loading || checkingResume}
                  className="btn-stamp px-8 py-3 text-lg sm:px-10 sm:py-4"
                >
                  {loading ? "…" : resumable ? "Start again" : "I’m ready"}
                </button>
                {resumable && (
                  <button
                    type="button"
                    onClick={continueJourney}
                    disabled={loading}
                    className="text-sm font-bold text-void-200 underline decoration-2 underline-offset-4 hover:text-void-50"
                  >
                    Continue where I left off
                  </button>
                )}
              </motion.div>
              <p className="label-type text-void-400">About 6 minutes · anonymous · no sign-up</p>
              {error && (
                <p className="text-sm font-bold text-alert" role="alert">
                  {error}
                </p>
              )}
            </div>
            <motion.div
              initial={{ opacity: 0, scale: 0.9, rotate: -8 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 1.6, ease: "easeOut" }}
              className="mx-auto aspect-square w-full max-w-[min(100%,72cqh)]"
            >
              <UnbornOrbit />
            </motion.div>
          </div>
        )}

        {phase === "choice" && (
          <div className="mx-auto w-full max-w-6xl space-y-[3.5cqh] px-6 sm:px-10">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="flex items-end justify-between gap-6"
            >
              <h2 className="riso-title font-serif text-[clamp(1.75rem,7cqh,3.5rem)] leading-none text-void-50">
                Where will you be born?
              </h2>
              <p className="label-type hidden max-w-[16rem] text-right text-void-400 sm:block">
                Choose a world. You won&apos;t know what you are until you get there.
              </p>
            </motion.div>
            <div className="grid grid-cols-2 gap-4 sm:gap-8">
              {(["EXISTING", "VEGAN"] as const).map((earth, i) => (
                <motion.div
                  key={earth}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.2, duration: 0.8 }}
                  className="h-full"
                >
                  <EarthChoiceCard
                    earth={earth}
                    title={EARTH_LABELS[earth]}
                    description={EARTH_DESCRIPTIONS[earth]}
                    disabled={loading}
                    onSelect={() => void selectEarth(earth)}
                  />
                </motion.div>
              ))}
            </div>
            {error && (
              <p className="text-center text-sm font-bold text-alert" role="alert">
                {error}
              </p>
            )}
          </div>
        )}

        {phase === "lifestyle" && (
          <LifestyleQuiz
            loading={loading}
            error={error}
            onSubmit={(answers) => void submitLifestyle(answers)}
          />
        )}

        {phase === "reveal" && assigned && (
          <SpeciesReveal assigned={assigned} onContinue={() => setPhase("life")} />
        )}

        {phase === "life" && assigned && publicId && filmForLife(assigned.slug) && (
          <FilmPlayer
            film={filmForLife(assigned.slug)!}
            journeyPublicId={publicId}
            assigned={assigned}
            showEncounter={getVariant(contentVariant).encounter}
            onEscapeAttempt={() => setEscapeAttempts((n) => n + 1)}
            onEncounterViewed={() => setEncounterSeen(true)}
            onDone={() => setPhase("impact")}
          />
        )}

        {phase === "life" && assigned && publicId && !filmForLife(assigned.slug) && (
          <LifeGame
            journeyPublicId={publicId}
            assigned={assigned}
            showEncounter={getVariant(contentVariant).encounter}
            consumption={lifestyle?.consumption ?? null}
            onEscapeAttempt={() => setEscapeAttempts((n) => n + 1)}
            onEncounterViewed={() => setEncounterSeen(true)}
            onDone={() => setPhase("impact")}
          />
        )}

        {phase === "impact" && publicId && (
          <ImpactAdjust
            journeyPublicId={publicId}
            initial={lifestyle?.consumption ?? {}}
            ageBracket={lifestyle?.ageBracket}
            journeyStartedAt={journeyStartedAt.current}
            onCommitted={(res, committed) => {
              setCommit({ result: res, committed });
              clearJourneyId();
              setPhase("results");
            }}
          />
        )}

        {phase === "results" && (
          <ResultsView
            commit={commit?.result ?? null}
            initial={lifestyle?.consumption ?? null}
            committed={commit?.committed ?? null}
            contentVariant={contentVariant}
            onRestart={restart}
          />
        )}
      </main>


    </div>
  );
}
