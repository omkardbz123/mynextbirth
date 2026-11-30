"use client";

/**
 * Small interface sounds, synthesised with Web Audio (no files): papery taps for
 * buttons, a stamp for the big buttons, ticks for sliders, and the games' thuds,
 * steps and wire rattles. Everything is quiet and short. Off when sound is off.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;

export function setSfxEnabled(on: boolean) {
  enabled = on;
}

function ac(): AudioContext | null {
  if (!enabled || typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

let noiseBuf: AudioBuffer | null = null;
function noise(c: AudioContext) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = c.createBufferSource();
  s.buffer = noiseBuf;
  return s;
}

/** A burst of filtered noise (paper, feathers, wire). */
function burst(c: AudioContext, t: number, { type = "bandpass", freq = 2000, q = 1, gain = 0.3, dur = 0.06 }: { type?: BiquadFilterType; freq?: number; q?: number; gain?: number; dur?: number }) {
  const src = noise(c);
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master!);
  src.start(t, Math.random() * 0.3);
  src.stop(t + dur + 0.02);
}

/** A soft pitched blip (wood, bells). */
function tone(c: AudioContext, t: number, { freq = 440, to, type = "sine", gain = 0.2, dur = 0.12, attack = 0.004 }: { freq?: number; to?: number; type?: OscillatorType; gain?: number; dur?: number; attack?: number }) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function play(fn: (c: AudioContext, t: number) => void) {
  const c = ac();
  if (!c || !master) return;
  fn(c, c.currentTime + 0.005);
}

export const sfx = {
  /** Any small button or link: a dry paper tap. */
  click: () =>
    play((c, t) => {
      burst(c, t, { freq: 3200, q: 0.8, gain: 0.18, dur: 0.035 });
      tone(c, t, { freq: 900, to: 600, type: "triangle", gain: 0.06, dur: 0.05 });
    }),
  /** The big stamped buttons: an ink stamp coming down. */
  stamp: () =>
    play((c, t) => {
      tone(c, t, { freq: 140, to: 70, gain: 0.35, dur: 0.14 });
      burst(c, t, { type: "lowpass", freq: 900, gain: 0.25, dur: 0.08 });
      burst(c, t + 0.012, { freq: 4200, q: 1.2, gain: 0.08, dur: 0.03 });
    }),
  /** Choosing an option: a little two-note pop. */
  select: () =>
    play((c, t) => {
      tone(c, t, { freq: 660, type: "triangle", gain: 0.12, dur: 0.08 });
      tone(c, t + 0.06, { freq: 990, type: "triangle", gain: 0.1, dur: 0.12 });
    }),
  /** Slider ticks; pitch follows the value (0…1). */
  tick: (v = 0.5) =>
    play((c, t) => {
      tone(c, t, { freq: 500 + v * 700, type: "square", gain: 0.025, dur: 0.025 });
    }),
  /** Your life is revealed: a soft bell. */
  reveal: () =>
    play((c, t) => {
      [523, 659, 784].forEach((f, i) => tone(c, t + i * 0.09, { freq: f, gain: 0.12, dur: 1.2, attack: 0.01 }));
    }),
  /** Into the film. */
  whoosh: () =>
    play((c, t) => {
      const src = noise(c);
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 0.7;
      f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(2400, t + 0.6);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      src.connect(f).connect(g).connect(master!);
      src.start(t);
      src.stop(t + 0.85);
    }),
  /** Crowd game: shoving into a feathered body. */
  push: () =>
    play((c, t) => {
      tone(c, t, { freq: 110, to: 60, gain: 0.3, dur: 0.16 });
      burst(c, t, { freq: 1500, q: 0.5, gain: 0.16, dur: 0.18 });
    }),
  /** Walk game: one heavy step on wet litter. */
  step: (tired = 0) =>
    play((c, t) => {
      tone(c, t, { freq: 90 - tired * 25, to: 50, gain: 0.32, dur: 0.12 });
      burst(c, t, { type: "lowpass", freq: 700 - tired * 300, gain: 0.18, dur: 0.1 });
    }),
  /** Walk game: the legs give way. */
  collapse: () =>
    play((c, t) => {
      tone(c, t, { freq: 120, to: 40, gain: 0.35, dur: 0.5 });
      burst(c, t + 0.05, { type: "lowpass", freq: 600, gain: 0.22, dur: 0.4 });
    }),
  /** Cage game: wire and latch rattling; weaker as strength (0…1) drops. */
  rattle: (strength = 1) =>
    play((c, t) => {
      for (let i = 0; i < 4; i++) burst(c, t + i * 0.035, { freq: 3600 + i * 400, q: 8, gain: 0.12 * strength, dur: 0.05 });
      tone(c, t, { freq: 1800, type: "square", gain: 0.03 * strength, dur: 0.08 });
    }),
  /** The gate opens: a rising, warm arpeggio. */
  gate: () =>
    play((c, t) => {
      [392, 494, 587, 784, 988].forEach((f, i) => tone(c, t + i * 0.11, { freq: f, type: "triangle", gain: 0.14, dur: 0.9, attack: 0.01 }));
      burst(c, t, { type: "highpass", freq: 6000, gain: 0.05, dur: 0.6 });
    }),
};
