"use client";

/**
 * Spoken lines (docs/chicken-film/NARRATION.md). One line plays at a time: a new line
 * stops the last. Files live at /audio/narration/<id>.mp3; a missing file is silent.
 */

let current: HTMLAudioElement | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

export function stopNarration() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (current) {
    const a = current;
    // A short fade so a cut line doesn't click.
    const fade = setInterval(() => {
      a.volume = Math.max(0, a.volume - 0.1);
      if (a.volume <= 0.01) {
        clearInterval(fade);
        a.pause();
      }
    }, 25);
  }
  current = null;
}

export function playNarration(id: string, { delay = 0, rate = 1, muted = false }: { delay?: number; rate?: number; muted?: boolean } = {}) {
  stopNarration();
  if (muted || typeof window === "undefined") return;
  timer = setTimeout(() => {
    const a = new Audio(`/audio/narration/${id}.mp3`);
    a.playbackRate = Math.min(rate, 1.5);
    a.volume = 1;
    a.onerror = () => {
      if (current === a) current = null;
    };
    current = a;
    void a.play().catch(() => {});
  }, delay);
}

export function setNarrationMuted(muted: boolean) {
  if (current) current.muted = muted;
}
