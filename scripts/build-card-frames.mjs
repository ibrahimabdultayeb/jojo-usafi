/**
 * node scripts/build-card-frames.mjs [--published <local product-media directory>] [--check]
 * Offline only. Without a published snapshot keep its existing measurements,
 * even when a local original changes. A snapshot replaces the entire published set.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const folder = new URL("../public/products/", import.meta.url);
const output = new URL("../src/components/product/card-frames.json", import.meta.url);
const previous = JSON.parse(await readFile(output, "utf8"));
const args = process.argv.slice(2).filter(arg => arg !== "--check");
assert.ok(!args.length || (args.length === 2 && args[0] === "--published" && args[1]), "Expected --published <directory>");
const snapshot = args[1];

async function measure(bytes) {
  const source = sharp(bytes);
  const { width, height } = await source.metadata();
  const { info } = await source.flatten({ background: "white" })
    .trim({ background: "white", threshold: 8 }).raw().toBuffer({ resolveWithObject: true });
  assert.ok(info.width && info.height && info.width / info.height <= .687,
    "Check the widest pack against the card's tag clearance before publishing");
  return [width, height, -info.trimOffsetLeft, -info.trimOffsetTop, info.width, info.height];
}

const local = {};
for (const file of (await readdir(folder)).sort()) {
  if (!file.endsWith(".webp")) continue;
  local[file.slice(0, -5)] = await measure(await readFile(new URL(file, folder)));
}

// Store the identifying part of the path once. -1 reuses the local measurement.
// Different files with identical bounds (e.g. the 5L range) share one tuple.
const versions = {};
const bounds = [];
function add(sku, code, frame) {
  const key = sku + "/" + code;
  if (String(local[sku]) === String(frame)) versions[key] = -1;
  else {
    const i = bounds.findIndex(b => String(b) === String(frame));
    versions[key] = i < 0 ? bounds.push(frame) - 1 : i;
  }
}
if (snapshot) {
  const skus = (await readdir(snapshot)).sort();
  assert.deepEqual(skus, Object.keys(local), "Expected a complete snapshot, one directory per SKU");
  for (const sku of skus) {
    const files = await readdir(join(snapshot, sku));
    assert.equal(files.length, 1, sku);
    const [name] = files;
    const bytes = await readFile(join(snapshot, sku, name));
    const code = createHash("sha256").update(bytes).digest("hex").slice(0, 8);
    assert.equal(name, sku.toLowerCase() + "-primary-" + code + ".webp", "Wrong file or checksum for " + sku);
    add(sku, code, await measure(bytes));
  }
} else {
  for (const [key, index] of Object.entries(previous.versions)) {
    const [sku, code] = key.split("/");
    add(sku, code, index === -1 ? previous[sku] : previous.bounds[index]);
  }
}

const lines = Object.entries({ ...local, versions, bounds })
  .map(([key, value]) => "  " + JSON.stringify(key) + ": " + JSON.stringify(value));
const text = "{\n" + lines.join(",\n") + "\n}\n";
if (process.argv.includes("--check")) {
  assert.equal((await readFile(output, "utf8")).replaceAll("\r\n", "\n"), text, "Stale product frames");
} else await writeFile(output, text);
console.log(Object.keys(local).length, "local,", Object.keys(versions).length, "published,", bounds.length, "extra frames");
