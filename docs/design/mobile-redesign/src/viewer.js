/* Viewer around the prototype: device frames, language, Now / New, screen list. */
(() => {
  const DEV = [
    { id: "360x800", w: 360, h: 800, label: "Phone", kind: "phone" },
    { id: "390x844", w: 390, h: 844, label: "iPhone", kind: "phone" },
    { id: "820x1180", w: 820, h: 1180, label: "Tablet", kind: "tablet" },
    { id: "1180x820", w: 1180, h: 820, label: "Tablet sideways", kind: "tablet" },
    { id: "1440x900", w: 1440, h: 900, label: "Laptop", kind: "laptop" },
    { id: "320x568", w: 320, h: 568, label: "Small phone", kind: "phone", extra: true },
    { id: "430x932", w: 430, h: 932, label: "Large phone", kind: "phone", extra: true },
  ];
  const GROUPS = [
    ["Browse", [["home", "Home"], ["shop", "Shop"], ["filter", "Filter & Sort"], ["product", "Product page"]]],
    ["Find", [["search", "Search"], ["menu", "Menu"]]],
    ["Buy", [["drawer", "Cart drawer"], ["cart", "Cart"], ["checkout1", "Checkout · 1 Details"], ["checkout2", "Checkout · 2 Delivery"], ["checkout3", "Checkout · 3 Payment"], ["order", "Order received"]]],
    ["After", [["track", "Track order"], ["contact", "Contact"]]],
  ];
  const NOTES = {
    home: ["New hero: the blue showroom wall continues above the stand, so the headline and the bright blue Shop All Products button never meet a bottle or the arch. No arrow circles: tap a bottle, or its small price tag on the pedestal.", "Curated Shelf next. Then the category tiles: no product photos, the Shop By Need line pattern behind each one, and the site's arrow, which plays once, slowly, when you hover the arrow itself (or tap the tile).", "Shop By Need is a swipeable row with the desktop line patterns behind the products.", "Closing banner removed; the footer is the only dark band. Prices are in TZS.", "Use “Home top section” to compare Version B: the same hero, with the stand's prices and Add buttons right under it."],
    shop: ["Pages instead of “Show More”: “1–12 of 48” at the top (the numbers roll), a compact pager beside it and the full pager at the bottom. The cards slide in the direction you go and the page pill glides.", "Choose 12, 24 or 48 per page, and how many per row: 1, 2 or 3 on phones, 2-4 on tablets, 3-5 on the Laptop 1440×900. Both choices are remembered.", "Filtering, sorting or searching goes back to page 1.", "One card per product, sizes inside; names wrap instead of being cut off; prices and Add buttons line up."],
    filter: ["Category first, then sort, then brand (8 shown, then “Show All Brands”).", "One button says how many products match before you apply."],
    product: ["Large photo; swipe to see each size (each size has its own photo).", "Price shown once; sizes; quantity; one Add To Cart.", "The bottom bar appears only after the Add button scrolls away, and shows this product's price, never the basket total.", "Internal item code removed. Delivery, payment and returns in plain rows."],
    search: ["Popular products with photos, prices and Add.", "Category tiles with the line patterns and the arrow that plays once.", "Live results as you type, with “See All” to open them in the shop."],
    menu: ["The desktop side drawer, from the right on every device: a blue panel, then green, then the menu, with its contents rising in turn. Closing slides it away.", "On phones a dimmed sliver of the page stays visible: tap it, or swipe the menu to the right, to close. The page behind never scrolls.", "Category tiles first (no photos, line patterns, the arrow that plays once), then Track Order, Contact and Language."],
    drawer: ["The same side drawer as the menu, from the right, with the dimmed sliver on phones.", "Compact lines: photo, name, size and unit price; stepper and line total. On the smallest phone the stepper and total get their own row.", "One remove control (the bin replaces − at quantity 1). One Checkout button; prices in TZS."],
    cart: ["Same compact lines; one Checkout, in the bottom bar.", "Summary without repeated buttons; “Continue Shopping” as a quiet link."],
    checkout1: ["Slim header: no announcement, breadcrumbs or subtitle.", "One main button, in the bottom bar.", "The phone number is checked on this step, with the message under the field. Try Continue with an empty form."],
    checkout2: ["Delivery areas as large tap rows with their fee (local test areas, labelled sample).", "Directions, notes and preferred time in one column."],
    checkout3: ["Payment choice, summary and Place Order with the total.", "Finished steps fold into one-line summaries with Edit."],
    order: ["The thank-you line repeats the phone number the shop will call, so a typo can be spotted.", "Order number to copy; Track This Order goes straight to the status."],
    track: ["Short form; the result shows the stage timeline (sample order).", "“What The Stages Mean” folded away until needed."],
    contact: ["One list style instead of five box styles.", "Contact numbers are sample until the owner adds them in Admin.", "Report a problem, delivery areas and returns fold open in place."],
  };
  const GAL = "../../qa/MOBILE-AUDIT-DEC22/gallery/";
  const NOWKEY = { home: "home", shop: "shop", product: "product", search: "search", menu: "menu", drawer: "drawer", cart: "cart", checkout1: "checkout", checkout2: "checkout", checkout3: "checkout", track: "track", contact: "contact" };
  const FULL = new Set(["home", "shop", "product", "cart", "checkout", "track", "contact"]);
  const GALDEV = { "320x568": ["en"], "360x800": ["en"], "390x844": ["en", "sw"], "430x932": ["en"], "820x1180": ["en"], "1024x1366": ["en"] };
  const EXTRA_NOW = window.JOJO_NOW || [];
  const OTHER = { filter: ["../../qa/MOBILE-AUDIT-DEC22/3-shop-checkout/S12-filter-sheet-en-360.png", "Filter sheet from the shop-and-checkout audit (360 wide, English)."], order: ["../../qa/MOBILE-AUDIT-DEC22/3-shop-checkout/S14-a-order-received-full-en-360.png", "Order received from the shop-and-checkout audit (360 wide, English)."] };

  const st = Object.assign({ d: "390x844", l: "en", v: "new", s: "home", top: "a", rm: "0" }, Object.fromEntries(new URLSearchParams(location.hash.slice(1))));
  const root = document.getElementById("viewer");
  let frame = null, ready = false;

  function nowSource(screen, dev, lang) {
    if (OTHER[screen]) return { src: OTHER[screen][0], note: OTHER[screen][1] };
    const key = NOWKEY[screen];
    if (!key) return null;
    const own = EXTRA_NOW.find(n => n.dev === dev && n.lang === lang && n.screen === key);
    if (own) return { src: own.src, note: own.note };
    const langs = GALDEV[dev];
    if (langs) {
      const l = langs.includes(lang) ? lang : "en";
      const kind = FULL.has(key) ? "full" : "shots";
      return { src: `${GAL}${kind}/${dev}_${l}_${key}.jpg`, note: `Audit capture, 22 Dec${l !== lang ? " — Kiswahili was not captured at this size, showing English" : ""}.`, warn: l !== lang };
    }
    const owned = EXTRA_NOW.find(n => n.dev === dev && n.screen === key);
    if (owned) return { src: owned.src, note: owned.note + " (English)", warn: true };
    return { src: `${GAL}${FULL.has(key) ? "full" : "shots"}/1024x1366_en_${key}.jpg`, note: "No audit capture at this size — showing the iPad Pro portrait (1024×1366) capture.", warn: true };
  }

  function sideHTML() {
    const dev = DEV.find(x => x.id === st.d) || DEV[1];
    const chip = (k, v, label, pressed) => `<button class="v-chip" data-k="${k}" data-v="${v}" aria-pressed="${pressed}">${label}</button>`;
    return `<h1>Jojo Usafi · new phone & tablet shop</h1><p class="v-sub">Clickable mockup for approval. Real products, names, prices and photos from the local catalogue. Anything not in the data is marked <b>Sample</b>.</p>
      <div class="v-grp"><span>Device</span><div class="v-chips">${DEV.filter(x => !x.extra).map(x => chip("d", x.id, `${x.label} <small>${x.w}×${x.h}</small>`, st.d === x.id)).join("")}</div>
        <div class="v-chips" style="margin-top:6px">${DEV.filter(x => x.extra).map(x => chip("d", x.id, `${x.label} <small>${x.w}×${x.h}</small>`, st.d === x.id)).join("")}</div></div>
      <div class="v-grp"><span>Language</span><div class="v-chips">${chip("l", "en", "English", st.l === "en")}${chip("l", "sw", "Kiswahili", st.l === "sw")}</div></div>
      <div class="v-grp"><span>Show</span><div class="v-chips">${chip("v", "new", "New design", st.v === "new")}${chip("v", "now", "Now (today's site)", st.v === "now")}${chip("v", "both", "Side by side", st.v === "both")}</div></div>
      ${st.s === "home" ? `<div class="v-grp"><span>Home top section</span><div class="v-chips">${chip("top", "a", "A · Shelf first <small>recommended</small>", st.top === "a")}${chip("top", "b", "B · Shop the stand", st.top === "b")}</div></div>` : ""}
      <div class="v-grp"><span>Motion</span><div class="v-chips">${chip("rm", "0", "Normal", st.rm !== "1")}${chip("rm", "1", "Reduced", st.rm === "1")}</div></div>
      <nav class="v-screens" aria-label="Screens">${GROUPS.map(([g, items]) => `<h2>${g}</h2>${items.map(([k, label]) => `<button data-screen="${k}" aria-current="${st.s === k}">${label}${NOWKEY[k] || OTHER[k] ? "" : " <small>new only</small>"}</button>`).join("")}`).join("")}</nav>
      <div class="v-notes"><h3>What changed on this screen</h3><ul>${(NOTES[st.s] || []).map(n => `<li>${n}</li>`).join("")}</ul></div>
      <p class="v-foot">Everything in the frame works: tap, swipe, choose sizes, add to cart, open and close panels. Design rules: <a href="NOTES.md" target="_blank">NOTES.md</a> · <button data-reset>Empty the cart</button></p>`;
  }

  /* The prototype frame is created once and never moved (moving an iframe reloads it). */
  let nowEl = null, newEl = null;
  function drawStage() {
    const dev = DEV.find(x => x.id === st.d) || DEV[1];
    const stage = root.querySelector(".v-stage");
    if (!newEl) {
      stage.innerHTML = `<div class="v-fit"><div class="v-frames"><div class="v-frame" data-now></div><div class="v-frame" data-new><b></b><div class="v-dev"><div class="v-scr"><iframe title="New design prototype" src="?app#/home"></iframe></div></div></div></div></div>`;
      nowEl = stage.querySelector("[data-now]"); newEl = stage.querySelector("[data-new]");
      frame = newEl.querySelector("iframe");
      frame.addEventListener("load", () => { ready = true; send({ lang: st.l, reduce: st.rm === "1", top: st.top, screen: st.s }); });
    }
    newEl.hidden = st.v === "now"; nowEl.hidden = st.v === "new";
    newEl.querySelector("b").innerHTML = `New design <small>${dev.label} ${dev.w}×${dev.h}</small>`;
    newEl.querySelector(".v-dev").className = `v-dev ${dev.kind}`;
    Object.assign(newEl.querySelector(".v-scr").style, { width: dev.w + "px", height: dev.h + "px" });
    if (!nowEl.hidden) {
      // Today's site was not captured at laptop size for this review: say so rather than show a stand-in.
      const n = dev.kind === "laptop" ? null : nowSource(st.s, st.d, st.l);
      nowEl.style.width = dev.w + (dev.kind === "tablet" ? 32 : dev.kind === "laptop" ? 28 : 24) + "px";
      nowEl.innerHTML = `<b>Now <small>today's site</small></b><div class="v-dev ${dev.kind}"><div class="v-scr" style="width:${dev.w}px;height:${dev.h}px"><div class="v-now">${n ? `<img src="${n.src}" alt="Today's ${st.s} screen" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'v-miss',textContent:'No capture of this screen at this size.'}))">` : `<div class="v-miss">${dev.kind === "laptop" ? "Today's site was not captured at laptop size for this review. Switch to New design, or choose a phone or tablet to compare." : "There is no capture of today's site for this screen. Choose another screen, or switch to New design."}</div>`}</div></div></div>${n ? `<span class="v-cap ${n.warn ? "warn" : ""}">${n.note}</span>` : ""}`;
    }
    requestAnimationFrame(fit);
  }

  function fit() {
    const stage = root.querySelector(".v-stage"), fitEl = root.querySelector(".v-fit"), frames = root.querySelector(".v-frames");
    if (!stage || !frames) return;
    frames.style.transform = "none";
    const w = frames.scrollWidth, h = frames.scrollHeight;
    const s = Math.min(1, (stage.clientWidth - 48) / w, (stage.clientHeight - 36) / h);
    frames.style.transform = `scale(${s})`;
    fitEl.style.width = w * s + "px"; fitEl.style.height = h * s + "px";
  }

  const send = msg => frame?.contentWindow?.postMessage({ jojo: "cmd", ...msg }, "*");
  function save() { history.replaceState(null, "", "#" + new URLSearchParams(st).toString()); }

  function draw(full) {
    if (full || !root.firstElementChild) root.innerHTML = `<div class="v"><aside class="v-side"></aside><main class="v-stage"></main></div>`;
    root.querySelector(".v-side").innerHTML = sideHTML();
    save();
  }

  root.addEventListener("click", e => {
    const c = e.target.closest("[data-k]"), sc = e.target.closest("[data-screen]");
    if (e.target.closest("[data-reset]")) { send({ resetCart: true }); return; }
    if (sc) { st.s = sc.dataset.screen; draw(); if (st.v !== "new") drawStage(); if (frame && ready) send({ screen: st.s, top: st.top }); return; }
    if (!c) return;
    const { k, v } = c.dataset, before = st[k]; st[k] = v; draw();
    if (k === "d" || k === "v") drawStage();
    if (k === "l") { if (st.v !== "new") drawStage(); send({ lang: v }); }
    if (k === "rm") send({ reduce: v === "1" });
    if (k === "top" && before !== v) send({ top: v, screen: "home" });
  });
  addEventListener("message", e => {
    const m = e.data; if (!m || !m.jojo) return;
    if (m.jojo === "route" && m.screen && m.screen !== st.s) { st.s = m.screen; draw(); if (st.v === "both") drawStage(); }
    if (m.jojo === "route" && m.lang && m.lang !== st.l) { st.l = m.lang; draw(); if (st.v !== "new") drawStage(); }
  });
  addEventListener("resize", () => requestAnimationFrame(fit));
  draw(true); drawStage();
})();
