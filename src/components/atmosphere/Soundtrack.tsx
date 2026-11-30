"use client";

import { useEffect, useRef, useState } from "react";
import { setSfxEnabled, sfx } from "@/lib/sfx";

type Mood = "dawn" | "dusk" | "bloom";

/** One loop per mood; the page theme (html[data-theme]) picks which one plays. */
const TRACKS: Record<Mood, { src: string; volume: number }> = {
  dawn: { src: "/audio/dawn.mp3", volume: 0.5 },
  dusk: { src: "/audio/dusk.mp3", volume: 0.32 },
  bloom: { src: "/audio/bloom.mp3", volume: 0.5 },
};
const MOODS = Object.keys(TRACKS) as Mood[];
const FADE_MS = 1800;
const KEY = "mnb-music";

function readMood(): Mood {
  const t = document.documentElement.dataset.theme;
  return t === "dusk" || t === "bloom" ? t : "dawn";
}

/**
 * Background score. Browsers block sound until the first tap, so it starts on the
 * first pointer or key press; the chip in the corner turns it off (remembered).
 */
export function Soundtrack() {
  const audio = useRef<Partial<Record<Mood, HTMLAudioElement>>>({});
  const fades = useRef<Partial<Record<Mood, number>>>({});
  const [on, setOn] = useState(true);
  const [started, setStarted] = useState(false);
  const [mood, setMood] = useState<Mood>("dawn");
  const [duck, setDuck] = useState(false);

  // Saved preference.
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === "off") setOn(false);
    } catch {}
  }, []);

  // Follow the page theme.
  useEffect(() => {
    setMood(readMood());
    const obs = new MutationObserver(() => setMood(readMood()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  // Step back while the film (and its narration) plays.
  useEffect(() => {
    const on = (e: Event) => setDuck(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener("mnb-duck", on);
    return () => window.removeEventListener("mnb-duck", on);
  }, []);

  // Interface sounds follow the same switch.
  useEffect(() => setSfxEnabled(on), [on]);

  // Every button and link answers with a sound; sliders tick.
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.("button, a, [role=button]") as HTMLElement | null;
      if (!el || el.hasAttribute("disabled") || el.dataset.sfx === "none") return;
      if (el.dataset.sfx === "stamp" || el.classList.contains("btn-stamp")) sfx.stamp();
      else if (el.hasAttribute("aria-pressed") || el.getAttribute("role") === "radio") sfx.select();
      else sfx.click();
    };
    let last = 0;
    const input = (e: Event) => {
      const el = e.target as HTMLInputElement;
      if (el?.type !== "range" || performance.now() - last < 45) return;
      last = performance.now();
      const min = Number(el.min || 0), max = Number(el.max || 100);
      sfx.tick((Number(el.value) - min) / Math.max(1, max - min));
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("input", input, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("input", input, true);
    };
  }, []);

  // Start on the first user gesture.
  useEffect(() => {
    if (started) return;
    const go = () => setStarted(true);
    window.addEventListener("pointerdown", go, { once: true });
    window.addEventListener("keydown", go, { once: true });
    return () => {
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
    };
  }, [started]);

  // Crossfade to the current mood (or fade everything out when off).
  useEffect(() => {
    if (!started) return;
    for (const m of MOODS) {
      const target = on && m === mood ? TRACKS[m].volume * (duck ? 0.45 : 1) : 0;
      let el = audio.current[m];
      if (!el) {
        if (target === 0) continue;
        el = new Audio(TRACKS[m].src);
        el.loop = true;
        el.preload = "auto";
        el.volume = 0;
        audio.current[m] = el;
      }
      fade(el, m, target);
    }
  }, [mood, on, started, duck]);

  function fade(el: HTMLAudioElement, m: Mood, target: number) {
    if (fades.current[m]) cancelAnimationFrame(fades.current[m]!);
    if (target > 0 && el.paused) el.play().catch(() => {});
    const from = el.volume;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - t0) / FADE_MS));
      el.volume = Math.max(0, Math.min(1, from + (target - from) * k));
      if (k < 1) fades.current[m] = requestAnimationFrame(step);
      else if (target === 0) el.pause();
    };
    fades.current[m] = requestAnimationFrame(step);
  }

  // Stop everything on unmount.
  useEffect(() => {
    const els = audio.current;
    return () => Object.values(els).forEach((el) => el?.pause());
  }, []);

  const toggle = () => {
    setStarted(true);
    setOn((v) => {
      try {
        localStorage.setItem(KEY, v ? "off" : "on");
      } catch {}
      return !v;
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Turn sound off" : "Turn sound on"}
      data-sfx="none"
      className="label-type fixed bottom-3 right-3 z-40 flex items-center gap-1.5 border-2 border-ink bg-paper px-2.5 py-1 text-[11px] text-ink shadow-stamp-sm"
    >
      <span aria-hidden className="flex h-3 items-end gap-[2px]">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-[3px] bg-ink"
            style={{ height: on && started ? `${[60, 100, 40][i]}%` : "25%", transition: "height .4s" }}
          />
        ))}
      </span>
      {on ? "Sound" : "Sound off"}
    </button>
  );
}
