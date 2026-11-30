export default function Loading() {
  return (
    <div
      className="flex min-h-[100cqh] items-center justify-center bg-void-950 text-void-400"
      role="status"
      aria-live="polite"
    >
      <span className="text-sm tracking-widest">Loading…</span>
    </div>
  );
}
