"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { CommitResult } from "@/lib/client-api";
import { Button } from "@/components/ui/Button";
import { ShareActions } from "@/components/share/ShareActions";
import { motion } from "framer-motion";
import { formatAnimals, reductions, type Consumption } from "@/lib/impact";
import { PRODUCT_BY_ID } from "@/content/products";
import { getVariant } from "@/content/experiments";
import { buildIcs, downloadIcs } from "@/lib/ics";

type Props = {
  commit: CommitResult | null;
  initial: Consumption | null;
  committed: Consumption | null;
  contentVariant: string | null;
  onRestart: () => void;
};

function useOrigin() {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  return origin;
}

export function ResultsView({ commit, initial, committed, contentVariant, onRestart }: Props) {
  const origin = useOrigin();
  const released = commit?.released ?? 0;
  const reduced = released > 0.005;
  const variant = getVariant(contentVariant);
  const changes = reductions(initial, committed);

  const shareUrl = reduced && commit ? `${origin}/s/${commit.shareToken}` : `${origin}/`;
  const shareText = reduced
    ? variant.shareText.replace("{n}", formatAnimals(released))
    : "Before you are born, you choose the Earth you’ll be born on. Then you live the life you’re given. What would your next birth be?";
  const checkinUrl = commit ? `${origin}/checkin/${commit.checkinToken}` : "";
  const [checkinCopied, setCheckinCopied] = useState(false);

  function addToCalendar() {
    if (!commit) return;
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + 30);
    downloadIcs(
      "mynextbirth-checkin.ics",
      buildIcs({
        uid: commit.checkinToken,
        date,
        title: "MyNextBirth: 30-day check-in",
        description: "How did your 30 days go? It takes a minute, and it's anonymous.",
        url: checkinUrl,
      })
    );
  }

  async function copyCheckin() {
    try {
      await navigator.clipboard.writeText(checkinUrl);
      setCheckinCopied(true);
      setTimeout(() => setCheckinCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  const totals = commit?.impactTotals;

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-[1fr_1.1fr] items-start gap-6 px-6 animate-fade-up sm:gap-12 sm:px-10">
      <div className="space-y-[3cqh]">
      <header className="space-y-3">
        {reduced ? (
          <>
            <p className="label-type inline-block -rotate-2 bg-riso-green px-3 py-1 text-paper">The gate is open</p>
            <motion.p
              initial={{ opacity: 0, scale: 0.8, rotate: -4 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 1.2 }}
              className="riso-title font-serif text-[clamp(3.5rem,20cqh,9rem)] leading-none tabular-nums text-earth-vegan-light"
            >
              {formatAnimals(released)}
            </motion.p>
            <h2 className="font-serif text-[clamp(1.3rem,5cqh,2.4rem)] leading-tight text-void-50">lives walked out of your gate.</h2>
          </>
        ) : (
          <h2 className="riso-title font-serif text-[clamp(1.75rem,8cqh,3.5rem)] leading-tight text-void-50">Thank you for living this life.</h2>
        )}
        {reduced && changes.length > 0 && (
          <ul className="space-y-1 text-sm text-void-300">
            {changes.map((c) => (
              <li key={c.product}>
                {PRODUCT_BY_ID[c.product].label}: {c.from} → {c.to} {c.to === 1 ? "serving" : "servings"} a week
              </li>
            ))}
          </ul>
        )}
      </header>

      {totals && totals.commitmentsWithReduction > 0 && (
        <p className="text-void-300">
          Together, {totals.commitmentsWithReduction.toLocaleString("en")}{" "}
          {totals.commitmentsWithReduction === 1 ? "person has" : "people have"} opened the gate for{" "}
          <span className="font-bold text-earth-vegan-light">{formatAnimals(totals.animalsReleased)} animals</span>.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="secondary" onClick={onRestart}>
          Begin again
        </Button>
        <Link href="/method" className="label-type px-2 py-2 text-void-300 hover:text-void-50 hover:underline">
          How we calculate
        </Link>
        <Link href="/privacy" className="label-type px-2 py-2 text-void-300 hover:text-void-50 hover:underline">
          Privacy
        </Link>
      </div>
      </div>

      <div className="space-y-5">
      <section className="sheet space-y-4 p-5 sm:p-7">
        <h3 className="font-serif text-2xl text-void-50">
          {reduced ? "Say it out loud" : "Invite someone"}
        </h3>
        <p className="text-sm text-void-300">
          {reduced
            ? "People who share a commitment are more likely to keep it. Your link shows only the number of animals — nothing about you."
            : "Send this to someone who has never imagined their next birth."}
        </p>
        {reduced && commit && (
          // eslint-disable-next-line @next/next/no-img-element -- server-rendered PNG card
          <img
            src={`/api/share/${commit.shareToken}/card`}
            alt={`Share card: I just opened the gate for ${formatAnimals(released)} animals.`}
            className="w-full max-w-md rounded-xl border-2 border-void-50"
            width={1200}
            height={630}
          />
        )}
        {origin && (
          <ShareActions
            title="MyNextBirth"
            text={shareText}
            url={shareUrl}
            imageUrl={reduced && commit ? `/api/share/${commit.shareToken}/card` : "/api/share/invite/card"}
            token={reduced ? commit?.shareToken : undefined}
            primaryLabel={reduced ? "Share my commitment" : "Share"}
          />
        )}
      </section>

      {commit?.tryFor30Days && (
        <section className="sheet space-y-4 bg-earth-vegan-dark p-5 sm:p-7">
          <h3 className="font-serif text-2xl text-void-50">Check in with yourself in 30 days</h3>
          <p className="text-sm text-void-300">
            We have no account and no email for you — so this link is how you come back. Keep it
            private: anyone with it can submit your check-in.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="secondary" onClick={addToCalendar}>
              Add a reminder to my calendar
            </Button>
            <Button type="button" variant="ghost" onClick={() => void copyCheckin()}>
              {checkinCopied ? "Check-in link copied" : "Copy check-in link"}
            </Button>
          </div>
        </section>
      )}

      </div>
    </div>
  );
}
