import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCommitmentByShareToken } from "@/lib/impact-service";
import { shareTokenSchema } from "@/lib/validation";
import { formatAnimals } from "@/lib/impact";
import { getSiteName } from "@/lib/env";
import { ShareVisitBeacon } from "./ShareVisitBeacon";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };

async function load(token: string) {
  if (!shareTokenSchema.safeParse(token).success) return null;
  return getCommitmentByShareToken(token).catch(() => null);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { token } = await params;
  const c = await load(token);
  const site = getSiteName();
  const title =
    c && c.animalsReleased > 0
      ? `Someone opened the gate for ${formatAnimals(c.animalsReleased)} animals`
      : `${site} — what would your next birth be?`;
  const description = "Choose the Earth of your next birth, then live the life you may receive. Anonymous, ~10 minutes.";
  const image = { url: `/api/share/${token}/card`, width: 1200, height: 630 };
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, images: [image], type: "website" },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function ShareLanding({ params }: Params) {
  const { token } = await params;
  const c = await load(token);
  if (!c) notFound();
  const released = c.animalsReleased;

  return (
    <main className="flex min-h-[100cqh] items-center justify-center bg-void-950 px-4 py-16 text-void-50">
      <ShareVisitBeacon token={token} />
      <div className="mx-auto max-w-xl space-y-8 text-center animate-fade-up">
        <p className="text-sm uppercase tracking-[0.3em] text-dawn-400/80">An invitation</p>
        <h1 className="font-serif text-4xl leading-tight sm:text-5xl">
          {released > 0
            ? `Someone you know just opened the gate for ${formatAnimals(released)} animals.`
            : "Someone you know just imagined their next birth."}
        </h1>
        {released > 0 && (
          <p className="text-lg text-void-200">
            The ones their plate would have needed for the rest of their life.
          </p>
        )}
        <p className="text-lg text-void-300">
          Before you are born, you choose the Earth you will be born on. Then you live the life
          you are given. What would yours be?
        </p>
        <Link
          href={`/?ref=${encodeURIComponent(token)}`}
          className="inline-flex items-center justify-center rounded-full bg-dawn-500/90 px-8 py-4 text-lg font-medium text-void-950 transition-colors hover:bg-dawn-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dawn-300"
        >
          Begin the experience
        </Link>
        <p className="text-sm text-void-500">Anonymous. No account. About ten minutes.</p>
      </div>
    </main>
  );
}
