import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description:
    "What MyNextBirth is, how the thought experiment works, and its limits as evidence.",
};

export default function AboutPage() {
  return (
    <div className="min-h-[100cqh] bg-void-950 text-void-100">
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Link
          href="/"
          className="text-sm text-dawn-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dawn-300 rounded"
        >
          ← Back to the experience
        </Link>
        <h1 className="mt-8 font-serif text-4xl text-void-50">About</h1>
        <p className="mt-4 text-lg text-void-300">
          MyNextBirth is an interactive ethical thought experiment. It invites
          you to imagine waiting before birth, choose the kind of Earth you would
          accept, and then discover which life you might receive on that Earth.
        </p>

        <section className="mt-10 space-y-4">
          <h2 className="font-serif text-2xl text-void-50">The idea</h2>
          <p className="text-void-300">
            Many people picture their future lives as human by default. This
            experience withholds species choice until after you commit to an
            Earth. You answer a few questions about everyday life — including how
            much of each animal product you eat in a week. In the world as it is, the
            life you receive is drawn from the lives those habits help create.
            At the end you see how many animals your habits add up to over your
            remaining lifetime, and you can choose to release some of them. The
            aim is to take seriously how everyday choices shape the lives of
            other animals — and to make changing them feel possible.{" "}
            <Link href="/method" className="text-dawn-300 hover:underline">
              How we calculate
            </Link>
            .
          </p>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="font-serif text-2xl text-void-50">Tone and limits</h2>
          <p className="text-void-300">
            The project advocates for veganism while insisting on factual
            credibility. Draft content is clearly marked. Wild life on a vegan
            Earth is not romanticised: hunger, predation, disease, and natural
            death remain. The ethical distinction highlighted is intentional human
            breeding and exploitation for avoidable purposes.
          </p>
          <p className="text-void-300">
            Results and aggregates are{" "}
            <strong className="font-medium text-void-100">
              not a scientific opinion poll
            </strong>
            . Self-selection, abandonment, and framing affect outcomes.
          </p>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="font-serif text-2xl text-void-50">How to use it</h2>
          <ol className="list-decimal space-y-2 pl-5 text-void-300">
            <li>Begin in the place before birth.</li>
            <li>Choose the world as it is, or a world where humans don’t use animals.</li>
            <li>Tell us roughly what you eat in a week.</li>
            <li>Live the life you are given, from the inside, a few moments at a time.</li>
            <li>Wake up, see the animals your plate needs, and choose whether to open the gate for some of them.</li>
          </ol>
        </section>

        <p className="mt-12">
          <Link
            href="/"
            className="inline-flex rounded-full bg-dawn-500/90 px-6 py-3 text-void-950 hover:bg-dawn-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dawn-300"
          >
            Start the experience
          </Link>
        </p>
      </div>
    </div>
  );
}
