/**
 * Shown only in portrait (see .orientation-guard in globals.css), where it replaces
 * the whole site. Pure CSS: no JavaScript, so it works before hydration too.
 */
export function OrientationGuard() {
  return (
    <div
      className="orientation-guard fixed inset-0 z-[100] flex-col items-center justify-center gap-8 bg-[rgb(244_236_221)] px-8 text-center text-[rgb(31_35_64)]"
      role="alertdialog"
      aria-label="Please turn your device to landscape"
    >
      <div className="relative h-40 w-40">
        <span className="absolute left-4 top-6 h-24 w-24 rounded-full bg-[rgb(255_200_46)] mix-blend-multiply" />
        <span className="absolute right-3 top-12 h-20 w-20 rounded-full bg-[rgb(255_72_176)] opacity-80 mix-blend-multiply" />
        <svg viewBox="0 0 80 80" className="absolute inset-0 m-auto h-28 w-28 animate-rotatephone" aria-hidden>
          <rect x="24" y="8" width="32" height="64" rx="6" fill="rgb(244 236 221)" stroke="rgb(31 35 64)" strokeWidth="3" />
          <line x1="36" y1="14" x2="44" y2="14" stroke="rgb(31 35 64)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="64" r="2.5" fill="rgb(31 35 64)" />
        </svg>
      </div>
      <div className="space-y-3">
        <p className="font-serif text-3xl leading-tight">Turn your world sideways.</p>
        <p className="font-mono text-sm uppercase tracking-[0.2em] opacity-70">
          This story plays in landscape only
        </p>
        <p className="text-sm opacity-70">On a computer, make the window wider than it is tall.</p>
      </div>
    </div>
  );
}
