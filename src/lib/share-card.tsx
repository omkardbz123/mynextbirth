import { ImageResponse } from "next/og";
import { formatAnimals } from "./impact";
import { doodleSvg } from "@/components/doodles/doodles";
import type { AnimalKind } from "@/content/products";

export const SHARE_CARD_SIZE = { width: 1200, height: 630 };

const WALKERS: AnimalKind[] = ["hen", "pig", "dairyCow", "sheep", "broiler", "fish", "calf"];

function icon(kind: AnimalKind, width: number) {
  const src = `data:image/svg+xml;base64,${Buffer.from(doodleSvg(kind, width)).toString("base64")}`;
  // eslint-disable-next-line @next/next/no-img-element -- satori renders <img>
  return <img src={src} width={width} height={width} alt="" />;
}

/** Commitment card (released > 0) or a generic invite card. */
export function renderShareCard(released: number | null) {
  const hasCommitment = released !== null && released > 0;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "#F4ECDD",
          color: "#1F2340",
          fontFamily: "serif",
          position: "relative",
        }}
      >
        {/* Riso spot inks */}
        <div style={{ position: "absolute", display: "flex", right: -120, top: -140, width: 520, height: 520, borderRadius: 999, background: "#FFC82E" }} />
        <div style={{ position: "absolute", display: "flex", right: 160, top: 170, width: 220, height: 220, borderRadius: 999, background: "#FF48B0", opacity: 0.7 }} />
        <div style={{ position: "absolute", display: "flex", left: -90, bottom: -120, width: 300, height: 300, borderRadius: 999, background: "#0078BF", opacity: 0.45 }} />
        <div style={{ display: "flex", fontSize: 26, letterSpacing: 8, color: "#1F2340" }}>
          <div style={{ display: "flex", background: "#00A95C", color: "#F4ECDD", padding: "6px 14px" }}>MYNEXTBIRTH</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: hasCommitment ? 76 : 68, lineHeight: 1.1, maxWidth: 1000, textShadow: "4px 3px 0 rgba(255,72,176,0.5)" }}>
            {hasCommitment
              ? `I just opened the gate for ${formatAnimals(released!)} animals.`
              : "Your next life is about to begin."}
          </div>
          <div style={{ display: "flex", fontSize: 36, color: "#46465A" }}>
            {hasCommitment
              ? "The ones my plate would have needed for the rest of my life."
              : "Which Earth would you choose to be born on?"}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
          <div style={{ display: "flex", width: 6, height: 90, background: "#1F2340", borderRadius: 3 }} />
          {WALKERS.map((k, i) => (
            <div key={k} style={{ display: "flex", transform: `rotate(${i % 2 ? 4 : -4}deg)` }}>
              {icon(k, 110)}
            </div>
          ))}
        </div>
      </div>
    ),
    SHARE_CARD_SIZE
  );
}
