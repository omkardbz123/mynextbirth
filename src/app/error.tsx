"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[100cqh] flex-col items-center justify-center bg-void-950 px-4 text-center text-void-100">
      <h1 className="font-serif text-3xl">Something went wrong</h1>
      <p className="mt-3 max-w-md text-void-400">
        The experience hit an unexpected error. You can try again without losing
        the rest of the site.
      </p>
      {error.digest && (
        <p className="mt-2 text-xs text-void-600">Reference: {error.digest}</p>
      )}
      <button
        type="button"
        onClick={reset}
        className="mt-8 rounded-full bg-dawn-500/90 px-6 py-3 text-void-950 hover:bg-dawn-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dawn-300"
      >
        Try again
      </button>
    </div>
  );
}
