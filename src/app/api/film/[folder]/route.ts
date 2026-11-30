import { NextResponse } from "next/server";
import manifest from "@/content/film/manifest.json";

/**
 * What exists for a film in public/film/<folder> (listed at build time by
 * scripts/film-manifest.mjs, since the server may have no filesystem):
 * - clips: IDs with a video ("2C" for 2C.mp4)
 * - stills: ID → file name of a still image ("2C" → "2C.jpg"), used until the video exists
 */
export async function GET(_req: Request, context: { params: Promise<{ folder: string }> }) {
  const { folder } = await context.params;
  if (!/^[a-z0-9-]{1,40}$/.test(folder)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const entry = (manifest as Record<string, { clips: string[]; stills: Record<string, string> }>)[folder];
  return NextResponse.json(entry ?? { clips: [], stills: {} }, { headers: { "Cache-Control": "public, max-age=60" } });
}
