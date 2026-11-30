// Lists the clips and stills in public/film/<folder> into src/content/film/manifest.json,
// so the app knows which clips exist without reading the disk at runtime (Workers have none).
import { readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), "public", "film");
const out = {};
for (const folder of readdirSync(root)) {
  if (!statSync(join(root, folder)).isDirectory()) continue;
  const clips = [];
  const stills = {};
  for (const f of readdirSync(join(root, folder)).sort()) {
    const m = /^([A-Za-z0-9]{1,8})\.(mp4|jpe?g|png|webp)$/i.exec(f);
    if (!m) continue;
    if (m[2].toLowerCase() === "mp4") clips.push(m[1]);
    else stills[m[1]] = f;
  }
  out[folder] = { clips, stills };
}
writeFileSync(join(process.cwd(), "src", "content", "film", "manifest.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`film manifest: ${Object.entries(out).map(([k, v]) => `${k} ${v.clips.length} clips`).join(", ")}`);
