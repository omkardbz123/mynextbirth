"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, animate, motion } from "framer-motion";
import { ServingsSlider } from "./ServingsSlider";
import { GateField, type FieldGroup } from "./GateField";
import { DoodleIcon } from "@/components/doodles/Doodle";
import {
  ANIMALS,
  ANIMAL_ORDER,
  PRODUCTS,
  type AgeBracket,
  type AnimalKind,
  type ProductId,
} from "@/content/products";
import {
  animalsAffected,
  formatAnimals,
  iconScale,
  normaliseConsumption,
  remainingYears,
  totalAnimals,
  type Consumption,
} from "@/lib/impact";
import { apiCommit, apiExperienceEvent, type CommitResult } from "@/lib/client-api";
import { cn } from "@/lib/utils";
import { sfx } from "@/lib/sfx";
import { playNarration, stopNarration } from "@/lib/narration";

type Props = {
  journeyPublicId: string;
  initial: Consumption;
  ageBracket: AgeBracket | null | undefined;
  journeyStartedAt: number;
  onCommitted: (result: CommitResult, committed: Consumption) => void;
};

type Servings = Record<ProductId, number>;

const PRESETS: { id: string; label: string; hint: string; apply: (s: Servings) => Servings }[] = [
  { id: "one-less", label: "One less a week", hint: "of each", apply: (s) => mapServings(s, (v) => Math.max(0, v - 1)) },
  // To the nearest half serving: 1 a week becomes ½ (every other week), not 0.
  { id: "halve", label: "Half as much", hint: "of everything", apply: (s) => mapServings(s, (v) => Math.round(v) / 2) },
  { id: "plant-based", label: "None at all", hint: "fully plant-based", apply: (s) => mapServings(s, () => 0) },
];

function mapServings(s: Servings, f: (v: number) => number): Servings {
  return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, f(v)])) as Servings;
}

function sameServings(a: Servings, b: Servings): boolean {
  return (Object.keys(a) as ProductId[]).every((k) => a[k] === b[k]);
}

function usePrefersReducedMotion() {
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

/** A number that rolls to its new value. */
function Rolling({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(value);
  useEffect(() => {
    const ctl = animate(last.current, value, {
      duration: 1.4,
      ease: "easeOut",
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = formatAnimals(Math.max(0, v));
      },
    });
    last.current = value;
    return () => ctl.stop();
  }, [value]);
  return (
    <span ref={ref} className={className}>
      {formatAnimals(value)}
    </span>
  );
}

const WAKE = ["I wake up.", "I'm me again.", "Right now, someone is living the life I just lived."];

export function ImpactAdjust({ journeyPublicId, initial, ageBracket, journeyStartedAt, onCommitted }: Props) {
  const start = useMemo(() => normaliseConsumption(initial), [initial]);
  const [servings, setServings] = useState<Servings>(start);
  const [saving, setSaving] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tune, setTune] = useState(false);
  const [wake, setWake] = useState(0);
  const reducedMotion = usePrefersReducedMotion();
  const years = remainingYears(ageBracket);

  const before = useMemo(() => animalsAffected(start, years), [start, years]);
  const now = useMemo(() => animalsAffected(servings, years), [servings, years]);
  const totalBefore = totalAnimals(before);
  const totalNow = totalAnimals(now);
  const released = Math.max(0, totalBefore - totalNow);
  const anyFood = totalBefore >= 0.01;
  const hasChange = released > 0.005;

  // Only options that free someone, and never two that come to the same plate
  // (eating one a week, "one less" and "none at all" are the same choice: keep the clearer one).
  const [picked, setPicked] = useState<string | null>(null);
  const options = useMemo(() => {
    const all = PRESETS.map((preset) => {
      const target = preset.apply(start);
      return { preset, target, frees: totalBefore - totalAnimals(animalsAffected(target, years)) };
    }).filter((o) => o.frees > 0.005);
    return all.filter((o, i) => !all.some((p, j) => j > i && sameServings(p.target, o.target)));
  }, [start, years, totalBefore]);

  const groups: FieldGroup[] = useMemo(
    () =>
      ANIMAL_ORDER.filter((k) => before[k] >= 0.01).map((k) => ({
        kind: k,
        before: before[k],
        now: Math.min(now[k], before[k]),
        scale: iconScale(before[k], 40),
      })),
    [before, now]
  );

  useEffect(() => {
    void apiExperienceEvent({ journeyPublicId, type: "IMPACT_VIEWED" });
  }, [journeyPublicId]);

  // Wake-up beat: three short lines on black, spoken, then the field.
  useEffect(() => {
    if (wake >= WAKE.length) return stopNarration();
    playNarration(`wake${wake + 1}`, { delay: 200 });
    const t = setTimeout(() => setWake((w) => w + 1), reducedMotion ? 400 : wake === WAKE.length - 1 ? 4200 : 1900);
    return () => clearTimeout(t);
  }, [wake, reducedMotion]);

  async function commit(tryFor30Days: boolean, values: Servings) {
    setSaving(true);
    setError(null);
    if (tryFor30Days) {
      setCelebrate(true);
      setTimeout(() => sfx.gate(), 150);
    }
    try {
      const [res] = await Promise.all([
        apiCommit({
          journeyPublicId,
          consumption: values,
          tryFor30Days,
          totalDurationMs: Date.now() - journeyStartedAt,
        }),
        new Promise((r) => setTimeout(r, tryFor30Days && !reducedMotion ? 2600 : 0)),
      ]);
      onCommitted(res, values);
    } catch (e) {
      setCelebrate(false);
      setError(e instanceof Error ? e.message : "Could not save");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-6 sm:px-10">
      <AnimatePresence>
        {wake < WAKE.length && (
          <motion.button
            type="button"
            key="wake"
            onClick={() => setWake(WAKE.length)}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-black px-6 text-center"
          >
            {WAKE.slice(0, wake + 1).map((l, i) => (
              <motion.p
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.2 }}
                className={cn("font-serif", i < 2 ? "text-2xl text-[#cfc6b4] sm:text-4xl" : "max-w-xl text-2xl text-[#f4ecdd] sm:text-4xl")}
              >
                {l}
              </motion.p>
            ))}
          </motion.button>
        )}
      </AnimatePresence>

      {!anyFood && (
        <header className="mb-5 space-y-3 text-center">
          <h2 className="riso-title font-serif text-[clamp(1.75rem,8cqh,3.5rem)] leading-tight text-void-50">Your fence is empty.</h2>
          <p className="text-void-300">You told us you eat none of these. No one is waiting.</p>
        </header>
      )}

      {anyFood && (
        <div className="grid grid-cols-[1.45fr_1fr] items-start gap-6 sm:gap-10">
          <div className="space-y-3">
            <header className="space-y-1">
              <h2 className="riso-title font-serif text-[clamp(1.3rem,5.5cqh,2.6rem)] leading-tight text-void-50">
                They are waiting behind your fence.
              </h2>
              <p className="text-[clamp(0.8rem,2.4cqh,1rem)] text-void-300">
                Every animal your plate needs for the rest of your life. About {years} years.
              </p>
            </header>

            <section className="sheet relative overflow-hidden">
              <GateField groups={groups} progress={totalBefore > 0 ? released / totalBefore : 0} celebrate={celebrate} reducedMotion={reducedMotion} />
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 sm:p-5">
                <div>
                  <p className="label-type text-void-300">Behind the fence</p>
                  <Rolling value={totalNow} className="font-serif text-[clamp(1.75rem,7cqh,3.75rem)] tabular-nums text-void-50" />
                </div>
                <div className="text-right">
                  <p className="label-type text-earth-vegan-light">Walking free</p>
                  <Rolling
                    value={released}
                    className={cn("font-serif text-[clamp(1.75rem,7cqh,3.75rem)] tabular-nums", hasChange ? "text-earth-vegan-light" : "text-void-500")}
                  />
                </div>
              </div>
            </section>

            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-void-300">
              {groups.map((g) => (
                <li key={g.kind} className="flex items-center gap-1.5">
                  <DoodleIcon kind={g.kind as AnimalKind} width={28} />
                  {formatAnimals(now[g.kind])} {now[g.kind] >= 0.95 && now[g.kind] < 1.05 ? ANIMALS[g.kind].singular : ANIMALS[g.kind].plural}
                  {g.scale > 1 && <span className="text-void-500">· 1 icon = {g.scale}</span>}
                </li>
              ))}
              <li>
                <Link href="/method" target="_blank" className="font-bold underline decoration-2 underline-offset-2 hover:text-void-50">
                  How we count
                </Link>
              </li>
            </ul>
          </div>

          <section className="space-y-[1.6cqh]">
            <p className="label-type inline-block -rotate-1 bg-riso-green px-3 py-1 text-paper [@media(max-height:520px)]:hidden">Your choice</p>
            <h3 className="font-serif text-[clamp(1.2rem,4.8cqh,2.2rem)] leading-tight text-void-50">Open the gate for 30 days?</h3>

            <div className="grid gap-[1.4cqh]" role="group" aria-label="Choose a change">
              {options.map(({ preset, target, frees }) => {
                const on = picked === preset.id && sameServings(servings, target);
                return (
                  <motion.button
                    key={preset.id}
                    type="button"
                    disabled={saving}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setPicked(on ? null : preset.id);
                      setServings(on ? start : target);
                    }}
                    aria-pressed={on}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-[clamp(0.3rem,1.4cqh,0.9rem)] text-left transition-all disabled:opacity-40",
                      on
                        ? "-rotate-1 border-void-50 bg-riso-green text-paper shadow-stamp-sm"
                        : "border-void-50/50 bg-void-900 text-void-50 hover:border-void-50"
                    )}
                  >
                    <span>
                      <span className="block font-serif text-[clamp(1rem,3.4cqh,1.25rem)] leading-tight">{preset.label}</span>
                      <span className={cn("block text-xs", on ? "text-paper/80" : "text-void-400")}>{preset.hint}</span>
                    </span>
                    <span className="text-right">
                      <span className="block font-serif text-[clamp(1.2rem,4.4cqh,1.9rem)] leading-none tabular-nums">{formatAnimals(frees)}</span>
                      <span className={cn("label-type block", on ? "text-paper/80" : "text-void-400")}>walk free</span>
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <div className="flex flex-col items-start gap-1.5">
              <motion.button
                type="button"
                disabled={saving || !hasChange}
                onClick={() => void commit(true, servings)}
                animate={hasChange && !saving && !reducedMotion ? { scale: [1, 1.03, 1] } : { scale: 1 }}
                transition={{ duration: 1.8, repeat: hasChange ? Infinity : 0 }}
                className="btn-stamp w-full px-6 py-[clamp(0.5rem,2.2cqh,0.85rem)] text-base sm:text-lg"
              >
                {celebrate ? "Opening the gate…" : hasChange ? `Open the gate for ${formatAnimals(released)}` : "Pick a change above"}
              </motion.button>
              {hasChange && !saving && (
                <p className="text-xs text-void-400 [@media(max-height:520px)]:hidden">I&apos;ll try it for 30 days. We&apos;ll check in after.</p>
              )}
              <div className="flex w-full items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setTune((v) => !v)}
                  aria-expanded={tune}
                  className="text-sm font-bold text-void-300 underline decoration-2 underline-offset-4 hover:text-void-50"
                >
                  {tune ? "Hide" : "Or choose food by food"}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void commit(false, start)}
                  className="shrink-0 text-sm font-bold text-void-400 underline decoration-2 underline-offset-4 hover:text-void-50 disabled:opacity-40"
                >
                  Not now
                </button>
              </div>
            </div>
            <AnimatePresence initial={false}>
              {tune && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="grid gap-3 pt-1 text-left">
                    {PRODUCTS.filter((p) => start[p.id] > 0).map((p) => (
                      <ServingsSlider
                        key={p.id}
                        product={p}
                        value={servings[p.id]}
                        reference={start[p.id]}
                        compact
                        onChange={(v) => setServings((s) => ({ ...s, [p.id]: v }))}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </div>
      )}

      {!anyFood && (
        <div className="flex justify-center pt-6">
          <button type="button" disabled={saving} onClick={() => void commit(false, servings)} className="btn-stamp px-8 py-3">
            {saving ? "Saving…" : "Continue"}
          </button>
        </div>
      )}

      {error && (
        <p className="mt-4 text-center text-sm font-bold text-alert" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
