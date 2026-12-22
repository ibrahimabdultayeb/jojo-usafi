/**
 * Crop evidence images out of gallery captures.
 *
 *   node crop.mjs <source.jpg> <out.jpg> <left> <top> <width> <height> [maxWidth]
 *   node crop.mjs --list crops.json        (batch: [{ src, out, box: [l,t,w,h], max?, note? }])
 *
 * Coordinates are in the source image's own pixels. Paths in a list file are
 * relative to the list file. Output is a compressed JPG.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

async function crop(src, out, [left, top, width, height], max) {
  const meta = await sharp(src).metadata();
  const box = {
    left: Math.max(0, Math.round(left)),
    top: Math.max(0, Math.round(top)),
    width: Math.round(Math.min(width, meta.width - Math.max(0, left))),
    height: Math.round(Math.min(height, meta.height - Math.max(0, top))),
  };
  let img = sharp(src, { limitInputPixels: false }).extract(box);
  if (max && box.width > max) img = img.resize({ width: max });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await img.jpeg({ quality: 80, mozjpeg: true }).toFile(out);
  return `${path.basename(out)} ${box.width}x${box.height}`;
}

const args = process.argv.slice(2);
if (args[0] === "--list") {
  const file = path.resolve(args[1]);
  const dir = path.dirname(file);
  const list = JSON.parse(fs.readFileSync(file, "utf8"));
  for (const item of list) {
    console.log(await crop(path.resolve(dir, item.src), path.resolve(dir, item.out), item.box, item.max));
  }
} else {
  const [src, out, l, t, w, h, max] = args;
  console.log(await crop(src, out, [+l, +t, +w, +h], max ? +max : undefined));
}
