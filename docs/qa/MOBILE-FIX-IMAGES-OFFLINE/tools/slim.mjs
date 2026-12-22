// Keep the committed evidence small: move regenerable full-frame comparison shots and second-run
// duplicates to a scratch folder (both runs stay recorded in measurements/*.json), and store the
// remaining large screenshots as WebP.
import { existsSync, mkdirSync, readdirSync, renameSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const scratch = join(process.env.TEMP ?? ".", "jojo-fix-images-offline");
mkdirSync(scratch, { recursive: true });
const move = (dir, name) => { mkdirSync(join(scratch, dir), { recursive: true }); renameSync(join(root, dir, name), join(scratch, dir, name)); };

for (const phase of ["before", "after"]) {
  const compare = join(root, phase, "compare");
  if (existsSync(compare)) for (const name of readdirSync(compare)) move(join(phase, "compare"), name);
  for (const name of readdirSync(join(root, phase))) {
    const file = join(root, phase, name);
    if (statSync(file).isDirectory()) continue;
    if (/-r2\.png$/.test(name)) { move(phase, name); continue; }
    if (name.endsWith(".png") && statSync(file).size > 250_000) {
      const out = file.replace(/\.png$/, ".webp");
      await sharp(file).webp({ quality: 86 }).toFile(out);
      unlinkSync(file);
    }
  }
}
console.log("scratch:", scratch);
