/**
 * Builds the cropped evidence images used in 1-design.md from the gallery
 * captures. Boxes are in CSS pixels of the captured device (the script scales
 * them to the image's real pixels), so they can be read against the page.
 *
 *   node docs/qa/MOBILE-AUDIT-DEC22/tools/make-evidence.mjs [only-id-prefix]
 * Writes ../evidence/crops/*.jpg
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, "..");
const out = path.join(base, "evidence", "crops");
fs.mkdirSync(out, { recursive: true });
const only = process.argv[2];

const G = (kind, device, lang, screen) => `gallery/${kind}/${device}_${lang}_${screen}.jpg`;
const shot = (device, screen, lang = "en") => G("shots", device, lang, screen);
const full = (device, screen, lang = "en") => G("full", device, lang, screen);

/** One crop as a buffer. box = [left, top, width, height] in CSS px (or image px when scale is given). */
async function cut({ src, box, scale, width }) {
  const file = path.join(base, src);
  const meta = await sharp(file).metadata();
  const m = /(\d+)x(\d+)_/.exec(path.basename(src));
  const s = scale ?? (m ? meta.width / Number(m[1]) : 1);
  const [l, t, w, h] = box ?? [0, 0, meta.width / s, meta.height / s];
  const rect = { left: Math.max(0, Math.round(l * s)), top: Math.max(0, Math.round(t * s)) };
  rect.width = Math.min(Math.round(w * s), meta.width - rect.left);
  rect.height = Math.min(Math.round(h * s), meta.height - rect.top);
  let img = sharp(file, { limitInputPixels: false }).extract(rect);
  if (width) img = img.resize({ width: Math.round(width) });
  return img.png().toBuffer();
}

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const text = (w, h, s, { size = 15, weight = 600, color = "#0f1b33", anchor = "start" } = {}) =>
  Buffer.from(`<svg width="${w}" height="${h}"><text x="${anchor === "middle" ? w / 2 : 4}" y="${Math.round(h * 0.7)}" text-anchor="${anchor}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}">${esc(s)}</text></svg>`);

/** Wrap a label to the width of its picture (approximate character width at 14px). */
function wrap(s, width) {
  const max = Math.max(12, Math.floor(width / 7.3));
  const lines = [];
  let line = "";
  for (const word of String(s).split(" ")) {
    if ((line + " " + word).trim().length > max && line) { lines.push(line); line = word; } else line = (line + " " + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}
const labelSvg = (w, lines, lineH) => Buffer.from(`<svg width="${w}" height="${lines.length * lineH + 6}">${lines.map((l, i) =>
  `<text x="4" y="${(i + 1) * lineH - 4}" font-family="Segoe UI, Arial, sans-serif" font-size="14" font-weight="600" fill="#33415c">${esc(l)}</text>`).join("")}</svg>`);

/** Lay out several crops in a row ("h") or a column ("v"), each with a (wrapped) label above it. */
async function collage(file, items, { dir = "h", gap = 16, title } = {}) {
  const lineH = 19;
  const parts = [];
  for (const it of items) {
    const buf = await cut(it);
    const meta = await sharp(buf).metadata();
    parts.push({ buf, w: meta.width, h: meta.height, lines: wrap(it.label ?? "", Math.max(meta.width, 150)) });
  }
  const head = title ? 34 : 0;
  const labelH = p => p.lines.length * lineH + 6;
  const maxLabel = Math.max(...parts.map(labelH));
  let W = dir === "h" ? parts.reduce((a, p) => a + p.w, 0) + gap * (parts.length + 1) : Math.max(...parts.map(p => p.w)) + gap * 2;
  if (title) W = Math.max(W, Math.round(title.length * 8.4) + gap * 2);
  const H = dir === "h" ? head + Math.max(...parts.map(p => p.h)) + maxLabel + gap * 2 : head + parts.reduce((a, p) => a + p.h + labelH(p), 0) + gap * (parts.length + 1);
  const layers = [];
  if (title) layers.push({ input: text(W, head, title, { size: 17 }), left: gap - 4, top: 6 });
  let x = gap, y = head + gap;
  for (const p of parts) {
    const label = dir === "h" ? maxLabel : labelH(p);
    layers.push({ input: labelSvg(Math.max(p.w, 150), p.lines, lineH), left: x - 4, top: y });
    layers.push({ input: p.buf, left: x, top: y + label });
    layers.push({ input: Buffer.from(`<svg width="${p.w}" height="${p.h}"><rect x="0.5" y="0.5" width="${p.w - 1}" height="${p.h - 1}" fill="none" stroke="#c9d1dd"/></svg>`), left: x, top: y + label });
    if (dir === "h") x += p.w + gap; else y += p.h + label + gap;
  }
  await sharp({ create: { width: W, height: H, channels: 3, background: "#f4f6f9" } }).composite(layers).jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(out, file));
  console.log("wrote", file, `${W}x${H}`);
}

/** Zoomed-out full page with section bands and labels on the right. */
async function pageMap(file, src, sections, { scale = 0.32, title } = {}) {
  const buf = await cut({ src, width: undefined });
  const meta = await sharp(buf).metadata();
  const w = Math.round(meta.width * scale), h = Math.round(meta.height * scale);
  const small = await sharp(buf).resize({ width: w }).png().toBuffer();
  const labelW = 430, head = title ? 34 : 0, pad = 16;
  const W = pad + w + 12 + labelW, H = head + h + pad * 2;
  const screenH = 844 * scale;
  let svg = `<svg width="${W}" height="${H}">`;
  // screen ruler
  for (let i = 0; i * screenH < h; i++) {
    const y = head + pad + i * screenH;
    svg += `<line x1="${pad - 8}" x2="${pad}" y1="${y}" y2="${y}" stroke="#94a3b8"/><text x="${pad - 10}" y="${y + 4}" font-family="Segoe UI, Arial" font-size="10" text-anchor="end" fill="#64748b">${i}</text>`;
  }
  for (const s of sections) {
    const y1 = head + pad + s.top * scale, y2 = head + pad + (s.top + s.height) * scale;
    svg += `<line x1="${pad}" x2="${pad + w + 10}" y1="${y1}" y2="${y1}" stroke="#e11d48" stroke-width="1" stroke-dasharray="3 3"/>`;
    svg += `<text x="${pad + w + 14}" y="${(y1 + y2) / 2 + 5}" font-family="Segoe UI, Arial" font-size="13.5" fill="#0f1b33"><tspan font-weight="700">${esc(s.name)}</tspan> · ${(s.height / 844).toFixed(1)} screens</text>`;
    if (s.note) svg += `<text x="${pad + w + 14}" y="${(y1 + y2) / 2 + 22}" font-family="Segoe UI, Arial" font-size="12" fill="#5b6577">${esc(s.note)}</text>`;
  }
  if (title) svg += `<text x="${pad - 4}" y="23" font-family="Segoe UI, Arial" font-size="17" font-weight="600" fill="#0f1b33">${esc(title)}</text>`;
  svg += `</svg>`;
  await sharp({ create: { width: W, height: H, channels: 3, background: "#f4f6f9" } })
    .composite([{ input: small, left: pad, top: head + pad }, { input: Buffer.from(svg), left: 0, top: 0 }])
    .jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(out, file));
  console.log("wrote", file, `${W}x${H}`);
}

const details = JSON.parse(fs.readFileSync(path.join(base, "evidence", "details.json"), "utf8"));
const homeSections = details.home["390x844"];
const names = { "showroom-hero": "Hero", "showroom-brands": "Brand logos", "showroom-needs": "Shop by Need (pinned)", "showroom-shelf": "Curated Shelf (first product cards)", "showroom-surfex": "Surfex video", "showroom-ordering": "How ordering works", "showroom-closing": "Closing banner", "showroom-footer": "Footer" };
const notes = { "showroom-hero": "taller than the screen; incl. On-the-stand list", "showroom-needs": "5 slides, the scroll distance shows as empty navy", "showroom-shelf": `first product card at ${details.homeFirstShelfCard}px = ${(details.homeFirstShelfCard / 844).toFixed(1)} screens down` };

const jobs = {
  "D01-home-map-390": () => pageMap("D01-home-map-390.jpg", full("390x844", "home"), homeSections.map(s => ({ ...s, name: names[s.name] ?? s.name, note: notes[s.name] })), { title: "Home on an iPhone (390×844): what you scroll through. Ruler = screens." }),
  "D01-first-screens": () => collage("D01-first-screens.jpg", [
    { src: shot("320x568", "home"), label: "320×568: no product card", width: 230 },
    { src: shot("390x844", "home"), label: "390×844: no product card", width: 260 },
    { src: shot("430x932", "home"), label: "430×932: no product card", width: 270 },
  ], { title: "Home, first screen on three phones" }),
  "D02-bars-390": () => collage("D02-bars-390.jpg", [
    { src: shot("390x844", "home"), box: [0, 0, 390, 106], label: "Top: announcement 44px + header 60px (5 controls)", width: 390 },
    { src: shot("390x844", "home"), box: [0, 712, 390, 132], label: "Bottom: trust strip cut by the 56px dock", width: 390 },
  ], { dir: "v", title: "Home 390×844: 160px (19%) of the first screen is bars" }),
  "D02-browsing": () => collage("D02-browsing.jpg", [
    { src: "evidence/state-shop-browsing-390.jpg", scale: 2, label: "Shop while browsing: 60 + 52 + 56 = 168px of bars", width: 300 },
    { src: shot("320x568", "shop"), label: "320×568 Shop: 29% bars, 0 whole cards", width: 260 },
    { src: shot("844x390", "product"), label: "Landscape product page: 45% bars", width: 560 },
  ], { title: "Bars and duplicated controls" }),
  "D03-card": () => collage("D03-card.jpg", [
    { src: shot("390x844", "shop"), box: [12, 346, 182, 360], label: "Shop card 390: product ≈12% of card", width: 300 },
    { src: full("390x844", "home"), box: [0, 1290, 390, 560], label: "Same site, Shop by Need: big packshots", width: 300 },
  ], { title: "Product photography: small in the shop, big in the showcase" }),
  "D04-repetition": () => collage("D04-repetition.jpg", [
    { src: full("390x844", "shop"), box: [0, 1440, 390, 1110], label: "Shop 390: pairs that differ only by size; badge on most cards", width: 330 },
  ], { title: "Shop grid: repetition" }),
  "D05-tablets": () => collage("D05-tablets.jpg", [
    { src: shot("768x1024", "shop"), label: "iPad mini Shop: 2 columns, 2 products", width: 330 },
    { src: shot("820x1180", "product"), label: "iPad Air product: empty half column", width: 330 },
    { src: shot("1024x1366", "home"), label: "iPad Pro home: ends in empty navy", width: 330 },
    { src: shot("768x1024", "menu"), label: "iPad mini menu: half empty", width: 330 },
  ], { title: "Tablets: phone layouts blown up" }),
  "D06-type": () => collage("D06-type.jpg", [
    { src: shot("390x844", "shop"), box: [20, 640, 170, 50], label: "Shop card price", width: 250 },
    { src: shot("390x844", "product"), box: [24, 596, 160, 46], label: "Product page price", width: 250 },
    { src: shot("390x844", "cart"), box: [256, 404, 112, 38], label: "Cart line total", width: 250 },
    { src: full("390x844", "home"), box: [18, 4342, 140, 34], label: "Home shelf price", width: 250 },
    { src: full("390x844", "home"), box: [150, 5460, 100, 70], label: "Monospace step label", width: 160 },
    { src: shot("390x844", "product"), box: [24, 640, 200, 30], label: "Product page label", width: 250 },
  ], { title: "One price, many treatments; a third typeface" }),
  "D07-title-case": () => collage("D07-title-case.jpg", [
    { src: shot("390x844", "cart"), box: [0, 775, 390, 69], label: "Cart bar", width: 390 },
    { src: shot("390x844", "contact"), box: [16, 478, 358, 60], label: "Contact", width: 390 },
    { src: shot("390x844", "checkout"), box: [30, 672, 330, 40], label: "Checkout label", width: 390 },
    { src: full("390x844", "home"), box: [0, 3920, 390, 80], label: "Home section heading", width: 390 },
  ], { dir: "v", title: "Title Case on every label and button" }),
  "D08-buttons": () => collage("D08-buttons.jpg", [
    { src: shot("390x844", "home"), box: [18, 366, 354, 54], label: "Home: Shop All Products" },
    { src: shot("390x844", "product"), box: [220, 786, 158, 52], label: "Product: Add To Cart" },
    { src: shot("390x844", "cart"), box: [170, 784, 208, 52], label: "Cart page: Checkout" },
    { src: shot("390x844", "drawer"), box: [10, 696, 370, 48], label: "Cart drawer: Checkout" },
    { src: shot("390x844", "checkout"), box: [144, 784, 234, 52], label: "Checkout: Continue" },
    { src: shot("390x844", "track"), box: [34, 614, 322, 60], label: "Track order" },
    { src: shot("390x844", "contact"), box: [14, 404, 362, 60], label: "Contact" },
    { src: shot("390x844", "notfound"), box: [18, 314, 354, 58], label: "404: Back To The Shop" },
    { src: shot("390x844", "menu"), box: [196, 186, 180, 60], label: "Menu: Shop All" },
    { src: "evidence/state-shop-browsing-390.jpg", scale: 2, box: [22, 186, 166, 50], label: "Shop card: Out Of Stock" },
  ].map(i => ({ ...i, width: (i.box[2]) * 1.0 })), { dir: "v", title: "The main button on each page (390×844)" }),
  "D09-colour": () => collage("D09-colour.jpg", [
    { src: full("390x844", "home"), box: [0, 4536, 390, 2158], label: "Home 390, last 2.6 screens: navy, light, navy, navy", width: 260 },
  ], { title: "Dark navy blocks dominate the lower home page" }),
  "D10-page-tops": () => collage("D10-page-tops.jpg", [
    { src: shot("390x844", "shop"), box: [0, 104, 390, 250], label: "Shop", width: 230 },
    { src: shot("390x844", "cart"), box: [0, 104, 390, 250], label: "Cart", width: 230 },
    { src: shot("390x844", "checkout"), box: [0, 104, 390, 250], label: "Checkout", width: 230 },
    { src: shot("390x844", "track"), box: [0, 104, 390, 250], label: "Track order (centred)", width: 230 },
    { src: shot("390x844", "contact"), box: [0, 104, 390, 250], label: "Contact (centred)", width: 230 },
  ], { title: "Page tops: breadcrumb + big title + subtitle; alignment changes" }),
  "D11-boxes": () => collage("D11-boxes.jpg", [
    { src: shot("390x844", "contact"), box: [0, 250, 390, 520], label: "Contact: five box styles", width: 300 },
    { src: shot("390x844", "checkout"), box: [0, 340, 390, 440], label: "Checkout: card in page, fields narrowed", width: 300 },
    { src: full("390x844", "product"), box: [0, 560, 390, 690], label: "Product: three different cards", width: 300 },
  ], { title: "Boxes inside boxes" }),
  "D12-product": () => collage("D12-product.jpg", [
    { src: shot("390x844", "product"), label: "390: price shown 3 times on first screen", width: 300 },
    { src: shot("320x568", "product"), label: "320: photo shrinks to 115px wide", width: 260 },
    { src: full("390x844", "product"), box: [16, 1036, 358, 206], label: "Internal item code shown to shoppers", width: 300 },
  ], { title: "Product page" }),
  "D13-menu": () => collage("D13-menu.jpg", [
    { src: shot("390x844", "menu"), label: "Menu 390: no imagery, bottom 45% empty", width: 280 },
    { src: shot("390x844", "notfound"), box: [0, 500, 390, 344], label: "404 page: category tiles with products", width: 280 },
  ], { title: "Menu vs the site's own best category design" }),
  "D14-search": () => collage("D14-search.jpg", [
    { src: shot("390x844", "search"), label: "Search 390 on open", width: 280 },
    { src: shot("768x1024", "search"), label: "Search 768 on open", width: 330 },
  ], { title: "Search sheet" }),
  "D15-cart": () => collage("D15-cart.jpg", [
    { src: shot("390x844", "drawer"), box: [0, 52, 390, 160], label: "Drawer line: trash in stepper + × button", width: 390 },
    { src: shot("390x844", "cart"), box: [0, 180, 390, 300], label: "Cart page: heavy line card, link beside the title", width: 390 },
  ], { dir: "v", title: "Cart drawer and cart page" }),
  "D16-sparkle": () => collage("D16-sparkle.jpg", [
    { src: shot("390x844", "home"), box: [250, 360, 135, 66], label: "Home CTA sparkle (390)", width: 270 },
    { src: shot("320x568", "home"), box: [190, 290, 125, 60], label: "Same at 320", width: 250 },
  ], { title: "Star sparkle on the main button reads as a glitch in still frames" }),
  "D17-template": () => collage("D17-template.jpg", [
    { src: full("390x844", "home"), box: [0, 3912, 390, 92], label: "Featured products", width: 390 },
    { src: full("390x844", "home"), box: [0, 4584, 390, 76], label: "Featured in action", width: 390 },
    { src: full("390x844", "home"), box: [0, 5266, 390, 120], label: "How ordering works", width: 390 },
    { src: full("390x844", "home"), box: [0, 5672, 390, 190], label: "Closing", width: 390 },
    { src: shot("390x844", "shop"), box: [22, 354, 172, 40], label: "Badge style", width: 260 },
  ], { dir: "v", title: "Every section: line + caps label + big heading." }),
  "D18-landscape": () => collage("D18-landscape.jpg", [
    { src: full("844x390", "home"), box: [0, 300, 844, 280], label: "Landscape home: hero photo stops ~80px short of the right edge", width: 600 },
    { src: shot("844x390", "shop"), label: "Landscape shop: no product on the first screen", width: 600 },
  ], { dir: "v", title: "Phone in landscape" }),
  "D19-repeats": () => collage("D19-repeats.jpg", [
    { src: full("390x844", "home"), box: [0, 846, 390, 240], label: "Home 390: On-the-stand list repeats the three hero products as text", width: 330 },
    { src: full("390x844", "home"), box: [0, 5690, 390, 1000], label: "Closing banner + footer repeat the hero line", width: 330 },
  ], { title: "Repeated messages" }),
};

for (const [id, job] of Object.entries(jobs)) {
  if (only && !id.startsWith(only)) continue;
  await job();
}
