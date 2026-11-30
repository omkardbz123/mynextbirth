import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCheckin } from "@/lib/impact-service";
import { shareTokenSchema } from "@/lib/validation";
import { CheckinForm } from "./CheckinForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "30-day check-in",
  robots: { index: false, follow: false },
};

export default async function CheckinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!shareTokenSchema.safeParse(token).success) notFound();
  const data = await getCheckin(token).catch(() => null);
  if (!data) notFound();
  return (
    <main className="min-h-[100cqh] bg-void-950 px-4 py-16 text-void-50">
      <CheckinForm token={token} data={data} />
    </main>
  );
}
