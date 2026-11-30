import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[100cqh] flex-col items-center justify-center bg-void-950 px-4 text-center text-void-100">
      <h1 className="font-serif text-3xl">Page not found</h1>
      <p className="mt-3 text-void-400">
        This path is not part of the thought experiment.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-full bg-dawn-500/90 px-6 py-3 text-void-950 hover:bg-dawn-400"
      >
        Return home
      </Link>
    </div>
  );
}
