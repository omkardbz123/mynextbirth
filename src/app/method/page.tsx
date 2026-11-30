import type { Metadata } from "next";
import Link from "next/link";
import {
  ANIMALS,
  LIFE_EXPECTANCY_YEARS,
  METHOD_SOURCES,
  MIN_REMAINING_YEARS,
  PRODUCTS,
} from "@/content/products";

export const metadata: Metadata = {
  title: "How we calculate",
  description:
    "How MyNextBirth turns weekly servings into the number of animals affected over a lifetime, with sources.",
};

function fmt(n: number): string {
  if (n >= 0.01) return n.toLocaleString("en", { maximumSignificantDigits: 3 });
  return n.toExponential(2);
}

export default function MethodPage() {
  return (
    <div className="min-h-[100cqh] bg-void-950 text-void-100">
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Link
          href="/"
          className="rounded text-sm text-dawn-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dawn-300"
        >
          ← Back to the experience
        </Link>
        <h1 className="mt-8 font-serif text-4xl text-void-50">How we calculate</h1>
        <p className="mt-4 text-lg text-void-300">
          The animal field counts the animals your weekly servings account for over your remaining
          lifetime. It is an estimate, and a deliberately conservative one.
        </p>

        <section className="mt-10 space-y-3">
          <h2 className="font-serif text-2xl text-void-50">The formula</h2>
          <p className="text-void-300">
            animals = servings per week × 52.18 weeks × remaining years × animals per serving
          </p>
          <p className="text-void-300">
            Remaining years = {LIFE_EXPECTANCY_YEARS} minus the middle of your age range (never fewer
            than {MIN_REMAINING_YEARS}). Only your age range is stored, never your exact age.
          </p>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="font-serif text-2xl text-void-50">Animals per serving</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-white/10 text-void-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Product</th>
                  <th className="py-2 pr-3 font-medium">Animal</th>
                  <th className="py-2 pr-3 font-medium">Per serving</th>
                  <th className="py-2 font-medium">Derivation</th>
                </tr>
              </thead>
              <tbody>
                {PRODUCTS.flatMap((p) =>
                  p.yields.map((y, i) => (
                    <tr key={`${p.id}-${y.animal}`} className="border-b border-white/5 align-top">
                      <td className="py-2 pr-3 text-void-100">{i === 0 ? p.label : ""}</td>
                      <td className="py-2 pr-3 text-void-300">{ANIMALS[y.animal].plural}</td>
                      <td className="py-2 pr-3 tabular-nums text-void-300">{fmt(y.perServing)}</td>
                      <td className="py-2 text-void-400">{y.derivation}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="font-serif text-2xl text-void-50">Why the real number is likely higher</h2>
          <ul className="list-disc space-y-2 pl-5 text-void-300">
            <li>We use high-yield industrial figures (more product per animal means fewer animals).</li>
            <li>Fish and prawn counts exclude bycatch and the wild fish ground into farmed-fish feed.</li>
            <li>Animals that die before slaughter (on farms, in transport) are not counted.</li>
            <li>Leather, wool and other non-food uses are not part of the field.</li>
          </ul>
        </section>

        <section className="mt-10 space-y-3">
          <h2 className="font-serif text-2xl text-void-50">Sources</h2>
          <ul className="space-y-3 text-sm">
            {METHOD_SOURCES.map((s) => (
              <li key={s.title} className="text-void-300">
                <span className="text-void-100">{s.title}</span> — {s.publisher}
                {s.url && (
                  <>
                    {" "}
                    <a href={s.url} className="text-dawn-300 underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer">
                      Link
                    </a>
                  </>
                )}
                <p className="mt-1 text-xs text-void-500">{s.notes}</p>
              </li>
            ))}
          </ul>
          <p className="text-xs text-void-500">
            Factors live in <code>src/content/products.ts</code> and can be adjusted per region.
          </p>
        </section>
      </div>
    </div>
  );
}
