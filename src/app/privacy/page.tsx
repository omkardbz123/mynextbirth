import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "How MyNextBirth collects anonymous journey events, retention, and your choices.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-[100cqh] bg-void-950 text-void-100">
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Link
          href="/"
          className="text-sm text-dawn-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dawn-300 rounded"
        >
          ← Back to the experience
        </Link>
        <h1 className="mt-8 font-serif text-4xl text-void-50">Privacy</h1>
        <p className="mt-4 text-void-300">
          MyNextBirth is designed to be anonymous. No login is required. We do
          not ask for your name, email address, phone number, or exact location.
        </p>

        <section className="mt-10 space-y-4">
          <h2 className="font-serif text-2xl text-void-50">What we collect</h2>
          <ul className="list-disc space-y-2 pl-5 text-void-300">
            <li>
              A random anonymous journey ID (stored in your browser so refreshes
              do not create duplicate completed journeys).
            </li>
            <li>
              Your Earth choices (initial and final), timestamps, and time taken
              to choose.
            </li>
            <li>
              Questionnaire answers about everyday habits: weekly servings of
              animal products, an age range (never your exact age), materials,
              places you visit, household animals. Anonymous; no name or contact
              details.
            </li>
            <li>
              What you change on the final screen (adjusted weekly servings),
              whether you chose a 30-day trial, and — if you use the check-in
              link — what you report 30 days later.
            </li>
            <li>
              Interactions inside the experience: escape attempts, whether you
              saw the encounter scene and your answer to “whose side were you
              on?”, and which version of the content you saw (we compare
              versions to learn what helps).
            </li>
            <li>Assigned life profile (species / industry context).</li>
            <li>
              Interaction events: journey started, stages opened, video starts /
              pauses / completions / skips / replays, text-only preferences,
              journey completion.
            </li>
            <li>
              Approximate video watch time and percentage watched (summaries, not
              continuous heartbeats).
            </li>
            <li>
              Optional referral and campaign parameters (e.g. UTM tags) if present
              in the link you used.
            </li>
            <li>
              Coarse device class (mobile / tablet / desktop) and a hashed,
              truncated request fingerprint used only for abuse prevention — never
              a raw IP address stored for profiling.
            </li>
          </ul>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="font-serif text-2xl text-void-50">Why we collect it</h2>
          <p className="text-void-300">
            First-party analytics measure whether this experience actually helps
            people move away from animal products: whether they complete it,
            what they change, whether it lasts, and whether they pass it on.
            This is impact measurement for a non-commercial project, not
            advertising profiling.
          </p>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="font-serif text-2xl text-void-50">Retention</h2>
          <p className="text-void-300">
            Journey data is retained according to the server configuration
            (default: 365 days) unless a shorter or longer period is set by the
            operator. Aggregate statistics may outlive individual event rows when
            re-computed from remaining data.
          </p>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="font-serif text-2xl text-void-50">Do Not Track</h2>
          <p className="text-void-300">
            Where practical, we respect the browser Do Not Track signal by flagging
            the journey. Core journey functionality still records anonymous
            choices needed to run the experience; optional third-party page
            analytics (Umami) are not loaded without consent when configured.
          </p>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="font-serif text-2xl text-void-50">
            Optional page analytics
          </h2>
          <p className="text-void-300">
            If the site operator enables Umami, a consent banner appears before
            that script loads. You can decline. Declining does not block the
            thought experiment.
          </p>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="font-serif text-2xl text-void-50">Sharing</h2>
          <p className="text-void-300">
            If you share your commitment, the link contains a random share token
            — not your journey ID — and shows only how many animals you
            released. We count how many times it was shared and opened, and
            whether people who open it start the experience, so we can see if
            it spreads. Your 30-day check-in link is a separate, private token:
            anyone who has it can submit your check-in, so keep it to yourself.
            Public aggregate charts never expose small segments that could
            identify a visitor.
          </p>
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="font-serif text-2xl text-void-50">Contact</h2>
          <p className="text-void-300">
            For privacy questions about this deployment, contact the site operator
            via the domain&apos;s published contact method.
          </p>
        </section>
      </div>
    </div>
  );
}
