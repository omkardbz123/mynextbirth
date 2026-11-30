"use client";

import { Button } from "@/components/ui/Button";
import { useShare, type ShareInput } from "./useShare";

/** Share button row: OS share sheet first, copy link + WhatsApp as fallbacks. */
export function ShareActions(props: ShareInput & { primaryLabel?: string }) {
  const { canNative, shareNative, copyLink, copied, whatsappHref, trackWhatsapp } = useShare(props);
  return (
    <div className="flex flex-wrap items-center gap-3">
      {canNative && (
        <Button type="button" size="lg" onClick={() => void shareNative()}>
          {props.primaryLabel ?? "Share"}
        </Button>
      )}
      <Button
        type="button"
        variant={canNative ? "secondary" : "primary"}
        size={canNative ? "md" : "lg"}
        onClick={() => void copyLink()}
      >
        {copied ? "Link copied" : "Copy link"}
      </Button>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        onClick={trackWhatsapp}
        className="btn-line px-5 py-3 text-sm"
      >
        WhatsApp
      </a>
    </div>
  );
}
