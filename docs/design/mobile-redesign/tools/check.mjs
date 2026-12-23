/**
 * Checks the prototype at every size and language and photographs each screen.
 *
 *   node docs/design/mobile-redesign/tools/check.mjs [outDir] [--only=home,shop] [--sizes=390x844]
 *
 * Reports: sideways scroll, elements running off the screen, overlapping tap
 * targets, tap targets under 44px, text sizes/weights in use, bars while
 * browsing, and (at 390x844) whether Home and Shop show a price and an Add
 * button above the bottom bar on arrival.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, devices } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(path.resolve(here, "../index.html")).href + "?app";
const args = process.argv.slice(2);
const out = args.find(a => !a.startsWith("--")) || path.join(os.tmpdir(), "jojo-mock");
const only = (args.find(a => a.startsWith("--only=")) || "").slice(7).split(",").filter(Boolean);
const sizes = ((args.find(a => a.startsWith("--sizes=")) || "").slice(8) || "320x568,360x800,390x844,430x932,820x1180,1180x820,1440x900").split(",");
const langs = ((args.find(a => a.startsWith("--langs=")) || "").slice(8) || "en,sw").split(",");
const extraCss = (args.find(a => a.startsWith("--css=")) || "").slice(6); // e.g. to prove a check catches a known fault
const centreTol = +((args.find(a => a.startsWith("--centre=")) || "").slice(9) || 1); // px a button's content may sit off centre
// --cart=SKU:QTY,... starts with those lines in the cart, so open quantity pills are checked too.
const cart = (args.find(a => a.startsWith("--cart=")) || "").slice(7).split(",").filter(Boolean).map(x => { const [sku, qty] = x.split(":"); return { sku, qty: +qty || 1 }; });
fs.mkdirSync(out, { recursive: true });
// shopPage2: the second page; shopLo / shopHi: the fewest and most products per row for the screen.
const SCREENS = ["home", "shop", "shopPage2", "shopLo", "shopHi", "filter", "product", "search", "menu", "drawer", "cart", "checkout1", "checkout2", "checkout3", "order", "track", "contact", "homeB", "lang"].filter(s => !only.length || only.includes(s));

const browser = await chromium.launch();
const report = [];
const fonts = new Map();
for (const size of sizes) {
  const [w, h] = size.split("x").map(Number);
  for (const lang of langs) {
    const laptop = w >= 1280;
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: !laptop, hasTouch: !laptop, userAgent: laptop ? undefined : w >= 600 ? devices["iPad Pro 11"].userAgent : devices["iPhone 14 Pro"].userAgent });
    await context.addInitScript(([l, c]) => { localStorage.setItem("jojo-mockup", JSON.stringify({ lang: l, cart: c, top: "a", reduce: true })); }, [lang, cart]);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    await page.goto(url + "#/home");
    if (extraCss) await page.addStyleTag({ content: extraCss });
    await page.waitForTimeout(500);
    for (const screen of SCREENS) {
      const cmd = screen === "homeB" ? { jojo: "cmd", top: "b", screen: "home" } : screen === "lang" ? { jojo: "cmd", screen: "menu" } : screen.startsWith("shop") ? { jojo: "cmd", top: "a", screen: "shop" } : { jojo: "cmd", top: "a", screen };
      await page.evaluate(m => window.postMessage(m, "*"), cmd);
      await page.waitForTimeout(450);
      if (screen === "shopPage2") { await page.evaluate(() => document.querySelector('.pager [data-p="2"]')?.click()); await page.waitForTimeout(350); }
      if (screen === "shopLo" || screen === "shopHi") { await page.evaluate(hi => { const b = [...document.querySelectorAll(".ptools [data-act=dens]")]; (hi ? b.at(-1) : b[0])?.click(); scrollTo({ top: 0, behavior: "instant" }); }, screen === "shopHi"); await page.waitForTimeout(350); }
      if (screen === "lang") { await page.click("[data-ov='lang']"); await page.waitForTimeout(350); }
      await page.evaluate(() => Promise.all([...document.images].filter(i => !i.complete && i.loading !== "lazy").map(i => new Promise(r => { i.onload = i.onerror = r; }))));
      await page.waitForTimeout(150);
      const m = await page.evaluate(centreTol => {
        const vw = innerWidth, vh = innerHeight;
        const visible = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && r.bottom > 0 && r.top < vh; };
        const inScroller = el => !!el.closest(".rail, .cats, .gal-track, .sizes, .loop, .logos, .catnav, .stb .cats, .rs-strip, .sh-b, .v-now");
        const overlay = document.querySelector(".ov [role=dialog], .ov .zoom");
        const scope = overlay || document.body;
        const offscreen = [];
        // Sideways scrollers may run past the edge; a panel body (.sh-b) scrolls only up and down,
        // so anything in it must stay inside the panel's own left and right edges.
        const hScroller = el => !!el.closest(".rail, .cats, .gal-track, .sizes, .loop, .logos, .catnav, .rs-strip, .v-now");
        // The quantity bar clips its own moving parts on purpose (CardStepper's overflow: clip): the
        // plus slides inside a box as wide as the bar, so only the part inside the bar counts. Any
        // other clipping still counts as running off (a panel that cuts its content off is a fault).
        const seen = el => { const r = el.getBoundingClientRect(), q = el.parentElement?.closest(".qs"); if (!q) return r; const b = q.getBoundingClientRect(); return { left: Math.max(r.left, b.left), right: Math.min(r.right, b.right) }; };
        for (const el of scope.querySelectorAll("*")) {
          if (!visible(el) || hScroller(el) || el.closest(".hero-canvas, .mclip, .tart")) continue; // decorative layers clipped by their tile
          const r = seen(el); if (r.right <= r.left) continue;
          const box = el.parentElement?.closest(".sh-b"), lim = box ? box.getBoundingClientRect() : { left: 0, right: vw };
          if (r.right > lim.right + 0.5 || r.left < lim.left - 0.5) offscreen.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} ${Math.round(r.left)}..${Math.round(r.right)}${box ? " (panel)" : ""}`);
        }
        const clipped = [];
        for (const el of scope.querySelectorAll("b, span, p, h1, h2, h3, a, button, label")) {
          // A category tile's box is wider than its text because its drawing bleeds off the edge on
          // purpose; its name is checked line by line below instead.
          if (!visible(el) || inScroller(el) || !el.textContent.trim() || el.closest(".mclip, .tart") || el.matches(".tile")) continue;
          { const vr = el.getBoundingClientRect(); if (vr.width <= 1 && vr.height <= 1) continue; } // visually hidden on purpose (for screen readers)
          const cs = getComputedStyle(el);
          // A label faded out on purpose (the other half of a cross-fade) cannot be seen, so it cannot look cut.
          if (+cs.opacity === 0) continue;
          if (cs.textOverflow === "ellipsis" || el.closest(".note, .srow, .mini .nm, .pbar, .abar, .hsearch")) continue;
          if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== "visible") clipped.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} "${el.textContent.trim().slice(0, 30)}"`);
        }
        // Inert controls (the hidden half of a quantity pill) cannot be reached, so they do not count.
        const targets = [...scope.querySelectorAll("a[href], button, input, select, textarea, [role=radio], [role=checkbox]")].filter(el => visible(el) && !el.closest("[aria-hidden=true], [inert]") && !el.disabled);
        const small = [];
        const rects = [];
        const CHROME = ".dock, .abar, .pbar, .hdr, .stb, .catnav, .prog";
        // Clip each target to the scroll container that shows it.
        const clip = (el, r) => { const sc = el.parentElement?.closest(".rail, .cats, .gal-track, .sizes, .rs-strip, .catnav, .sh-b"); if (!sc) return r; const s = sc.getBoundingClientRect(); const c = { left: Math.max(r.left, s.left), right: Math.min(r.right, s.right), top: Math.max(r.top, s.top), bottom: Math.min(r.bottom, s.bottom) }; c.width = c.right - c.left; c.height = c.bottom - c.top; return c; };
        for (const el of targets) {
          const raw = el.getBoundingClientRect();
          const r = clip(el, raw);
          if (r.width <= 1 || r.height <= 1) continue;
          // Cut off by the edge of a scrolling area (or the screen): its full size is what counts.
          const partly = Math.round(r.width) < Math.round(raw.width) || Math.round(r.height) < Math.round(raw.height) || raw.bottom > vh || raw.top < 0;
          if (partly && raw.width >= 43.5 && raw.height >= 43.5) { rects.push([el, r]); continue; }
          if (inScroller(el) && (r.right > vw || r.left < 0)) continue;
          const inline = el.closest("p") && el.tagName === "A";
          // A larger tap area drawn by an absolutely positioned ::after (the hero bottles, the
          // compact card's round plus) counts at its real size.
          const after = getComputedStyle(el, "::after");
          const hitW = after.content !== "none" && after.position === "absolute" ? Math.max(r.width, parseFloat(after.width) || 0) : r.width;
          const hitH = after.content !== "none" && after.position === "absolute" ? Math.max(r.height, parseFloat(after.height) || 0) : r.height;
          if (!inline && (hitW < 43.5 || hitH < 43.5)) small.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} "${(el.getAttribute("aria-label") || el.textContent).trim().slice(0, 24)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
          rects.push([el, r]);
        }
        const overlaps = [];
        for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
          const [a, ra] = rects[i], [b, rb] = rects[j];
          if (a.contains(b) || b.contains(a)) continue;
          // Page content scrolling under a fixed or sticky bar is normal: the bar is on top.
          if (!!a.closest(CHROME) !== !!b.closest(CHROME)) continue;
          const x = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left), y = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
          if (x > 2 && y > 2) overlaps.push(`${a.className || a.tagName} × ${b.className || b.tagName} (${Math.round(x)}x${Math.round(y)})`);
        }
        // Text running under a control: prices and stock notes vs the button in the same row. A
        // 120px quantity bar in a row (search, Surfex, the Version B stand) must leave the text 12px
        // clear: "in the price row if both fit clearly" (owner, 23 Dec).
        for (const row of scope.querySelectorAll(".buy, .srow, .lrow, .line .ctl, .abar, .pbar, .mini .row, .ordno")) {
          if (!visible(row)) continue;
          const slot = [...row.querySelectorAll(":scope > .qs")].find(visible);
          const btn = slot || row.querySelector("button, a.btn"); if (!btn) continue;
          const b = btn.getBoundingClientRect(), gap = slot ? 12 : 0;
          for (const tx of row.querySelectorAll(".price, .note, .tx b, .tx span")) {
            if (btn.contains(tx) || !visible(tx) || tx.closest(".qs")) continue;
            // The text itself (a price fills its column's width); an ellipsis box is its own edge.
            let r = tx.getBoundingClientRect();
            if (getComputedStyle(tx).textOverflow !== "ellipsis") { const rg = document.createRange(); rg.selectNodeContents(tx); r = rg.getBoundingClientRect(); }
            const x = Math.min(r.right + gap, b.right) - Math.max(r.left, b.left), y = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
            if (x > 1 && y > 1) overlaps.push(slot ? `text "${tx.textContent.trim().slice(0, 16)}" ${Math.round(b.left - r.right)}px from the quantity bar (12px needed)` : `text "${tx.textContent.trim().slice(0, 16)}" under ${btn.className || btn.tagName} (${Math.round(x)}x${Math.round(y)})`);
          }
        }
        // Centring (from tools/check-centres.mjs, every screen): in every button that shows only a
        // number, an icon or a short label (6 characters or fewer), the visible content's centre must
        // sit within 1px of the centre of the visible button, across and down. The visible button
        // is the pill for chips and filter pills (whose hit area is larger). Badges and visually
        // hidden text are not content.
        const offCentre = [];
        const shownText = el => { for (let n = el; n && n !== document.body; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === "none" || cs.visibility === "hidden" || n.matches(".vh, .badge, [data-badge]")) return false; } return true; };
        for (const el of scope.querySelectorAll("button, a.ibtn, a.btn, a.pg-step, .dock a")) {
          // List rows are laid out left to right on purpose (sidebar, menu list, radios, folds), as
          // is a dropdown's label beside its chevron.
          // An open quantity bar's plus sits at the right end of a wider button on purpose: the rest
          // of the button, the count included, keeps adding (CardStepper).
          if (el.matches(".side button, .mlist > *, .radio, .opt, .check, .acc > button, .lchoice, .hsearch, .srow > a, .scrim, .dscrim, .gsel-t, .qs[data-open=true] > .qs-add")) continue;
          // Every rendered button on the page counts, above or below the fold (centring does not
          // depend on scrolling); only those cut off sideways in a swipe row are skipped.
          const r0 = el.getBoundingClientRect(), cs0 = getComputedStyle(el);
          if (!r0.width || !r0.height || cs0.visibility === "hidden" || el.closest("[aria-hidden=true], [inert], .tart, .mclip")) continue;
          if (r0.left < 0 || r0.right > vw) continue;
          const sc = el.parentElement?.closest(".rail, .cats, .gal-track, .sizes, .catnav, .rs-strip"); if (sc) { const s = sc.getBoundingClientRect(); if (r0.left < s.left || r0.right > s.right) continue; }
          const parts = [];
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          let text = "";
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            if (!n.textContent.trim() || !shownText(n.parentElement)) continue;
            text += n.textContent.trim();
            const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width) parts.push(r);
          }
          const icons = [...el.querySelectorAll("svg")].filter(s => shownText(s) && s.getBoundingClientRect().width > 0 && !s.closest(".tart, .mclip"));
          if (text.replace(/\s/g, "").length > 6 || (!text && !icons.length)) continue;
          parts.push(...icons.map(s => s.getBoundingClientRect()));
          if (!parts.length) continue;
          const c = { l: Math.min(...parts.map(p => p.left)), r: Math.max(...parts.map(p => p.right)), t: Math.min(...parts.map(p => p.top)), b: Math.max(...parts.map(p => p.bottom)) };
          const box = (el.matches(".chip, .pill") && el.firstElementChild ? el.firstElementChild : el).getBoundingClientRect();
          const dx = (c.l + c.r) / 2 - (box.left + box.right) / 2, dy = (c.t + c.b) / 2 - (box.top + box.bottom) / 2;
          if (Math.abs(dx) > centreTol || Math.abs(dy) > centreTol) offCentre.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0] || el.dataset.act || ""} "${(text || el.getAttribute("aria-label") || "").slice(0, 14)}" ${dx > 0 ? "+" : ""}${dx.toFixed(1)},${dy > 0 ? "+" : ""}${dy.toFixed(1)}px`);
        }
        // Shop toolbar: the range text must not touch any control beside it.
        for (const bar of scope.querySelectorAll(".ptools")) {
          const rg = document.createRange(); const rangeEl = bar.querySelector(".range"); if (!rangeEl || !visible(bar)) continue;
          rg.selectNodeContents(rangeEl);
          for (const r of rg.getClientRects()) for (const c of bar.querySelectorAll("button, select")) {
            const b = c.getBoundingClientRect(), x = Math.min(r.right, b.right) - Math.max(r.left, b.left), y = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
            if (x > -2 && y > 0) overlaps.push(`range text touches ${c.tagName.toLowerCase()}.${c.className || c.dataset.act} (${Math.round(x)}px)`);
          }
        }
        // Product rows: across each row of a grid (and each shelf), every card's name, size, price and
        // quantity bar start at the same height (within 1px), whatever the length of the names.
        for (const grid of scope.querySelectorAll(".grid[data-grid], .rail")) {
          const rows = new Map();
          for (const pc of grid.querySelectorAll(":scope > .pc, :scope > li > .pc")) { const top = Math.round(pc.getBoundingClientRect().top); rows.set(top, [...(rows.get(top) || []), pc]); }
          for (const cards of rows.values()) {
            if (cards.length < 2 || !cards[0].getBoundingClientRect().height) continue; // every row, above or below the fold
            const part = (pc, sel) => { const el = [...pc.querySelectorAll(sel)].find(e => { const cs = getComputedStyle(e); return cs.display !== "none" && cs.visibility !== "hidden" && e.getBoundingClientRect().height; }); return el ? el.getBoundingClientRect().top : null; };
            for (const [name, sel] of [["name", ".pc-name b"], ["size", ".pc-det > .sizes, .pc-det > .gsel, .pc-det > .pc-one"], ["price", ".pc-amt > .price:not(.pc-w)"], ["quantity bar", ".pc-body > .qs"]]) {
              const tops = cards.map(pc => part(pc, sel)).filter(v => v !== null);
              if (tops.length > 1 && Math.max(...tops) - Math.min(...tops) > 1) overlaps.push(`row of ${cards.length} (${cards.map(c => c.dataset.card).join(",")}): ${name} out of line by ${(Math.max(...tops) - Math.min(...tops)).toFixed(1)}px`);
            }
          }
        }
        // The page switcher below the products is one line: Previous, the numbers and Next never
        // wrap apart (on phones it is the only page switcher).
        for (const pager of scope.querySelectorAll(".pager")) {
          const parts = [...pager.querySelectorAll(".pg-step, .pg-nums button, .pg-gap")].filter(e => e.getBoundingClientRect().height);
          const mids = parts.map(e => { const r = e.getBoundingClientRect(); return (r.top + r.bottom) / 2; });
          if (mids.length > 1 && Math.max(...mids) - Math.min(...mids) > 1) overlaps.push(`page switcher wraps onto ${new Set(mids.map(Math.round)).size} lines`);
        }
        // Category tiles: every line of the name stays inside the tile's padding.
        for (const tile of scope.querySelectorAll(".tile")) {
          if (!visible(tile) || inScroller(tile)) continue;
          const tr = tile.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(tile.querySelector(".lbl"));
          if ([...rg.getClientRects()].some(l => l.right > tr.right - 8 || l.left < tr.left + 8 || l.bottom > tr.bottom - 8)) clipped.push(`tile "${tile.textContent.trim()}" name not inside its padding`);
        }
        // Product cards = FamilyCard (owner, 23 Dec; brain/DESIGN.md). On every card, above or below
        // the fold:
        //  - the name, size, price, tag and bar stay whole inside the card, and no text is cut;
        //  - nothing covers the photo: nothing of the card's body lies over it, the tag keeps to its
        //    own column beside (or above) the pack, and a tap on the pack reaches the photo;
        //  - the size and the price share one row, size left and price right, at least 4px apart;
        //  - chips show only when they fit (they never swipe); the size button's label is never cut;
        //  - the quantity bar is the last row, spans the card's inner width and is 44px tall.
        const shown = el => { if (!el) return false; const cs = getComputedStyle(el); return cs.display !== "none" && cs.visibility !== "hidden" && el.getBoundingClientRect().width > 0; };
        const hit2 = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > .5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > .5;
        for (const pc of scope.querySelectorAll(".pc")) {
          if (!pc.getBoundingClientRect().height) continue;
          const cr = pc.getBoundingClientRect(), id = pc.dataset.card;
          for (const el of pc.querySelectorAll(".pc-name b, .pc-name span, .pc-amt > .price, .chip > span, .gsel-t, .pc-one, .pc-tag, .qs")) {
            if (!shown(el)) continue; const r = el.getBoundingClientRect();
            // (A compact card's type line may end in an ellipsis, as on the site; the link keeps the full name.)
            const textCut = !el.matches(".qs, .gsel-t, .pc-name b") && getComputedStyle(el).textOverflow !== "ellipsis" && el.scrollWidth > el.clientWidth + 1;
            if (r.left < cr.left - .5 || r.right > cr.right + .5 || r.top < cr.top - .5 || r.bottom > cr.bottom + .5 || textCut) clipped.push(`card ${id}: ${el.className || el.tagName} "${el.textContent.trim().slice(0, 20)}" not whole`);
          }
          const photoEl = pc.querySelector(".pc-photo"), photo = photoEl.getBoundingClientRect(), frame = pc.querySelector(".pc-frame").getBoundingClientRect(), tag = pc.querySelector(".pc-tag");
          for (const el of pc.querySelectorAll(".pc-body *")) if (shown(el) && hit2(el.getBoundingClientRect(), photo)) { overlaps.push(`card ${id}: ${el.className || el.tagName} lies over the photo`); break; }
          if (shown(tag) && hit2(tag.getBoundingClientRect(), frame)) overlaps.push(`card ${id}: the tag "${tag.textContent.trim()}" lies over the pack`);
          const fx = frame.left + frame.width / 2, fy = frame.top + frame.height / 2, sc = pc.closest(".rail")?.getBoundingClientRect() || { left: 0, right: vw };
          if (fy > 0 && fy < vh && fx > Math.max(0, sc.left) && fx < Math.min(vw, sc.right)) {
            const h = document.elementFromPoint(fx, fy);
            if (h && !photoEl.contains(h) && !h.closest(CHROME) && !h.closest(".ov, .gsel-menu")) overlaps.push(`card ${id}: something covers the photo (${h.className || h.tagName})`);
          }
          const det = pc.querySelector(".pc-det"), sizeEl = [...det.querySelectorAll(":scope > .sizes, :scope > .gsel, :scope > .pc-one")].find(shown), amt = det.querySelector(".pc-amt > .price:not(.pc-w)");
          if (!sizeEl) clipped.push(`card ${id}: no size shown`);
          else {
            const rg = document.createRange(); rg.selectNodeContents(amt); const a = rg.getBoundingClientRect();
            let s = sizeEl.getBoundingClientRect();
            // A single size is plain text: its text's right edge for the gap, its 44px line for the row.
            if (sizeEl.matches(".pc-one")) { const r2 = document.createRange(); r2.selectNodeContents(sizeEl); s = { ...s.toJSON(), right: r2.getBoundingClientRect().right }; }
            if (sizeEl.matches(".sizes")) { const last = [...sizeEl.querySelectorAll(".chip > span")].at(-1).getBoundingClientRect(); s = { ...s.toJSON(), right: last.right }; if (sizeEl.scrollWidth > sizeEl.clientWidth + 1) clipped.push(`card ${id}: the size chips do not fit (they would swipe)`); }
            if (a.left - s.right < 3.5) overlaps.push(`card ${id}: price ${(a.left - s.right).toFixed(1)}px from the size (4px needed)`);
            if (a.top < s.top - .5 || a.bottom > s.bottom + .5) overlaps.push(`card ${id}: size and price not on one row`);
            const lab = sizeEl.querySelector(".gsel-l"), chev = sizeEl.querySelector(".gsel-c");
            if (lab) { const r3 = document.createRange(); r3.selectNodeContents(lab); const l = r3.getBoundingClientRect(), c = chev.getBoundingClientRect(), t0 = sizeEl.getBoundingClientRect(); if (l.left < t0.left - .5 || l.right > c.left + .5 || lab.scrollWidth > lab.clientWidth + .5) clipped.push(`card ${id}: the size button's label "${lab.textContent}" is cut or under its chevron`); }
          }
          const body = pc.querySelector(".pc-body"), bar = body.lastElementChild;
          if (!bar?.matches(".qs")) clipped.push(`card ${id}: the quantity bar is not the last row`);
          else {
            const br = bar.getBoundingClientRect(), bc = body.getBoundingClientRect(), bs = getComputedStyle(body), L = bc.left + parseFloat(bs.paddingLeft), R = bc.right - parseFloat(bs.paddingRight);
            if (Math.abs(br.left - L) > .5 || Math.abs(br.right - R) > .5 || Math.abs(br.height - 44) > .5) clipped.push(`card ${id}: the bar is not the full inner width (${Math.round(br.left - L)}, ${Math.round(R - br.right)}) or not 44px (${br.height})`);
            if (br.top < det.getBoundingClientRect().bottom - .5) overlaps.push(`card ${id}: the bar runs into the size and price row`);
          }
        }
        // Hero: the copy keeps 8px clear of every bottle, price tag, the arch and the ribbed panel.
        const heroHits = [];
        const canvas = document.querySelector(".hero-canvas");
        if (canvas && visible(canvas) && !overlay) {
          const c = canvas.getBoundingClientRect();
          const R = (x1, y1, x2, y2) => ({ left: c.left + c.width * x1, top: c.top + c.height * y1, right: c.left + c.width * x2, bottom: c.top + c.height * y2 });
          const scene = [["arch", R(.533, .15, .672, .75)], ["ribbed panel", R(.656, .08, .772, .72)], ...[...document.querySelectorAll(".stand img, .ptag")].map(el => [el.closest(".stand")?.className.split(" ")[1] || el.className.split(" ")[1], el.getBoundingClientRect()])];
          const boxes = [];
          for (const el of document.querySelectorAll(".hero-copy :is(h1, .eyebrow, .hero-lede)")) if (visible(el)) { const rg = document.createRange(); rg.selectNodeContents(el); for (const r of rg.getClientRects()) boxes.push([el.tagName.toLowerCase(), r]); }
          for (const el of document.querySelectorAll(".hero-copy .actions > *")) if (visible(el)) boxes.push([el.className.split(" ").pop(), el.getBoundingClientRect()]);
          for (const [n, r] of boxes) for (const [sn, s] of scene) {
            const x = Math.min(r.right + 8, s.right) - Math.max(r.left - 8, s.left), y = Math.min(r.bottom + 8, s.bottom) - Math.max(r.top - 8, s.top);
            if (x > 0 && y > 0) heroHits.push(`hero ${n} within 8px of ${sn}`);
          }
        }
        overlaps.push(...new Set(heroHits));
        // No plain browser dropdown, ever (brain/ANIMATIONS.md: every dropdown is Glide Select). A
        // native select that is visible on screen, or in the page below the fold, is a fault; a
        // visually hidden one (1px, for a form) is not.
        for (const s of document.querySelectorAll("select")) {
          const r = s.getBoundingClientRect(), cs = getComputedStyle(s);
          if (r.width > 1 && r.height > 1 && cs.display !== "none" && cs.visibility !== "hidden" && +cs.opacity > 0) clipped.push(`native select on screen ("${(s.getAttribute("aria-label") || s.name || "").slice(0, 24)}"): use Glide Select`);
        }
        // Money is written TZS everywhere (owner, 23 Dec); "TSh" anywhere on screen is a fault.
        if (/TSh/.test(document.body.innerText + [...document.querySelectorAll("[aria-label]")].map(e => e.getAttribute("aria-label")).join(" "))) clipped.push('"TSh" on screen (should be TZS)');
        const fontset = {};
        for (const el of scope.querySelectorAll("*")) {
          if (!visible(el)) continue;
          if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
          const cs = getComputedStyle(el);
          const k = `${cs.fontFamily.split(",")[0].replace(/"/g, "")} ${cs.fontSize} ${cs.fontWeight}`;
          fontset[k] = (fontset[k] || 0) + 1;
        }
        const bars = [...document.querySelectorAll(".hdr, .dock, .stb, .pbar.show, .abar, .catnav, .prog")].filter(visible).map(el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { c: el.className.split(" ")[0], top: Math.round(r.top), h: Math.round(Math.min(r.bottom, vh) - Math.max(r.top, 0)), pos: cs.position }; });
        let firstBuy = null;
        const dockTop = document.querySelector(".dock") && visible(document.querySelector(".dock")) ? document.querySelector(".dock").getBoundingClientRect().top : vh;
        const buy = [...document.querySelectorAll(".pc .qs, .stand-strip .mini .row")].find(visible);
        if (buy) { const r = buy.getBoundingClientRect(); firstBuy = { bottom: Math.round(r.bottom), dockTop: Math.round(dockTop), clear: r.bottom <= dockTop }; }
        return { overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth, offscreen: offscreen.slice(0, 6), clipped: clipped.slice(0, 6), small: small.slice(0, 8), overlaps: overlaps.slice(0, 6), offCentre: [...new Set(offCentre)].slice(0, 12), fontset, bars, firstBuy, pageH: document.documentElement.scrollHeight };
      }, centreTol);
      for (const [k, v] of Object.entries(m.fontset)) fonts.set(k, (fonts.get(k) || 0) + v);
      const file = path.join(out, `${size}_${lang}_${screen}.jpg`);
      await page.screenshot({ path: file, type: "jpeg", quality: 70 });
      let browsing = null;
      if ((screen === "shop" || screen === "home") && w < 600) {
        for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 260); await page.waitForTimeout(90); }
        await page.waitForTimeout(450);
        browsing = await page.evaluate(() => { const vh = innerHeight; let px = 0; for (const el of document.querySelectorAll(".hdr, .dock, .stb")) { const r = el.getBoundingClientRect(); if (r.bottom > 1 && r.top < vh - 1 && getComputedStyle(el).display !== "none") px += Math.min(r.bottom, vh) - Math.max(r.top, 0); } return { px: Math.round(px), share: Math.round(px / vh * 100) }; });
        await page.screenshot({ path: path.join(out, `${size}_${lang}_${screen}-browsing.jpg`), type: "jpeg", quality: 70 });
        await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      }
      report.push({ size, lang, screen, ...m, browsing, errors: errors.splice(0) });
      if (screen === "lang" || screen === "homeB") await page.keyboard.press("Escape");
    }
    await context.close();
  }
}
await browser.close();
fs.writeFileSync(path.join(out, "report.json"), JSON.stringify({ report, fonts: [...fonts].sort((a, b) => b[1] - a[1]) }, null, 1));
let problems = 0;
for (const r of report) {
  const issues = [];
  if (r.overflowX > 0) issues.push(`sideways scroll ${r.overflowX}px`);
  if (r.offscreen.length) issues.push(`off screen: ${r.offscreen.join("; ")}`);
  if (r.clipped.length) issues.push(`clipped: ${r.clipped.join("; ")}`);
  if (r.overlaps.length) issues.push(`overlap: ${r.overlaps.join("; ")}`);
  if (r.small.length) issues.push(`small targets: ${r.small.join("; ")}`);
  if (r.offCentre.length) issues.push(`off centre: ${r.offCentre.join("; ")}`);
  if (r.errors.length) issues.push(`errors: ${r.errors.join("; ")}`);
  if (issues.length) { problems++; console.log(`${r.size} ${r.lang} ${r.screen}: ${issues.join(" | ")}`); }
}
for (const r of report.filter(r => r.size === "390x844" && ["home", "shop", "homeB"].includes(r.screen))) console.log(`FIRST BUY ${r.lang} ${r.screen}: ${JSON.stringify(r.firstBuy)} browsing ${JSON.stringify(r.browsing)}`);
for (const r of report.filter(r => r.browsing && r.size !== "390x844")) console.log(`browsing ${r.size} ${r.lang} ${r.screen}: ${JSON.stringify(r.browsing)}`);
const sizesUsed = new Set([...fonts.keys()].map(k => k.split(" ").at(-2))), weights = new Set([...fonts.keys()].map(k => k.split(" ").at(-1)));
console.log("font sizes used:", [...sizesUsed].sort((a, b) => parseFloat(a) - parseFloat(b)).join(", "), "| weights:", [...weights].sort().join(", "));
console.log(`${report.length} screens checked, ${problems} with something to look at. Screenshots: ${out}`);
