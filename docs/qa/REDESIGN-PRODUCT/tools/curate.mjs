// Copies the report's chosen captures beside REPORT.md as compact JPEGs. No server needed.
import sharp from "sharp";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const qa = path.resolve(here, "..");
const s = p => path.join(qa, "shots", p);
const picks = [
  [s("compare-final/compare-en-390x844.png"), "compare-en-390.jpg"],
  [s("compare-final/compare-sw-320x568.png"), "compare-sw-320.jpg"],
  [s("compare-final/compare-en-820x1180.png"), "compare-en-820.jpg"],
  [s("compare-final/compare-en-844x390.png"), "compare-en-844x390.jpg"],
  [s("sheets/sheet-multix-multipurpose-detergent-lemon-fresh-5lt-en.png"), "sheet-2-sizes-en.jpg"],
  [s("sheets/sheet-zaptic-antiseptic-250ml-sw.png"), "sheet-3-sizes-sw.jpg"],
  [s("sheets/sheet-simba-car-wash-shampoo-5lt-en.png"), "sheet-1-size-en.jpg"],
  [s("sheets/sheet-ozone-liquid-laundry-detergent-ocean-breeze-5lt-sw.png"), "sheet-sold-out-long-name-sw.jpg"],
  [s("sheets/sheet-flax-floor-disinfectant-pine-1lt-en.png"), "sheet-low-stock-en.jpg"],
  [s("missing/multix-multipurpose-detergent-lemon-fresh-5lt-sw-390x844.png"), "missing-photo-sw-390.jpg"],
  [s("missing/multix-multipurpose-detergent-lemon-fresh-5lt-en-820x1180.png"), "missing-photo-en-820.jpg"],
  [s("laptop-prod/multix-multipurpose-detergent-lemon-fresh-5lt-en-1440.png"), "laptop-unchanged-en-1440.jpg"],
];
for (const [from, to] of picks) {
  if (!existsSync(from)) { console.log("missing", from); continue; }
  await sharp(from).flatten({ background: "#fff" }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(qa, to));
}
// Motion strips: JPEG copies in motion/, the PNG originals removed (samples JSON kept).
const motion = path.join(qa, "motion");
mkdirSync(motion, { recursive: true });
for (const f of readdirSync(motion).filter(f => f.endsWith(".png"))) {
  await sharp(path.join(motion, f)).flatten({ background: "#fff" }).jpeg({ quality: 85, mozjpeg: true }).toFile(path.join(motion, f.replace(/\.png$/, ".jpg")));
  rmSync(path.join(motion, f));
}
console.log("curated", picks.length, "captures + motion strips");
