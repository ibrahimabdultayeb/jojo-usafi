/* Jojo Usafi · mobile & tablet redesign · clickable prototype (no framework).
   Data: window.JOJO_DATA (exported from the LOCAL catalogue). Wording: STR. */
(() => {
  const D = window.JOJO_DATA;
  const FAMS = D.families;
  const byId = new Map(FAMS.map(f => [f.id, f]));
  const bySku = new Map();
  FAMS.forEach(f => f.sizes.forEach(s => bySku.set(s.sku, { f, s })));
  const zones = D.zones.filter(z => !/qa/i.test(z.slug));
  const CAT_ORDER = ["laundry-care", "kitchen", "washroom-and-surface-care", "housekeeping", "personal-care", "vehicle-care"];
  const TILE = { "laundry-care": "laundry", kitchen: "kitchen", "washroom-and-surface-care": "washroom", housekeeping: "housekeeping", "personal-care": "personal", "vehicle-care": "vehicle" };
  const TYPES = /^(Multipurpose Detergent|Dishwashing Liquid|Floor Disinfectant|Toilet Cleaner|Liquid Laundry Detergent|Fabric Softener|Bleach|Handwash|Shower Gel|Hand Sanitizer)\s+(.+)$/;
  const SAMPLE = { name: "Asha Juma", phone: "0712 884 210", order: "JU-10428", directions: "Mikocheni B, near the market" };

  const saved = (() => { try { return JSON.parse(localStorage.getItem("jojo-mockup") || "{}"); } catch { return {}; } })();
  const S = {
    lang: saved.lang || "en", cart: saved.cart || [], sel: {}, top: saved.top || "a", reduce: !!saved.reduce,
    route: { name: "home", id: null, q: {} }, ov: null, ovData: {},
    shop: { cat: null, sort: "best", brands: [], q: "", page: 1 }, draft: null,
    // Remembered: products per page, and products per row for each kind of screen.
    view: { per: [12, 24, 48].includes(saved.view?.per) ? saved.view.per : 12, dens: { ...(saved.view?.dens || {}) } },
    co: { step: 1, name: "", phone: "", email: "", remember: true, zone: null, directions: "", notes: "", time: "any", pay: "cash", err: {} },
    order: null, track: { shown: false, no: "", phone: "" }, open: {}, search: "", allBrands: false, annIdx: 0,
  };
  const persist = () => { try { localStorage.setItem("jojo-mockup", JSON.stringify({ lang: S.lang, cart: S.cart, top: S.top, reduce: S.reduce, view: S.view })); } catch {} };

  /* ---------- helpers ---------- */
  const t = (k, v = {}) => { let s = STR[S.lang][k] ?? STR.en[k] ?? k; if (typeof s === "string") for (const [a, b] of Object.entries(v)) s = s.replaceAll(`{${a}}`, b); return s; };
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fmt = n => Number(n).toLocaleString("en-US");
  // Money is written TZS (owner, 23 Dec 2026), never "TSh".
  const CUR = "TZS";
  const P = (n, cls = "") => `<span class="price ${cls}"><span class="cur">${CUR}</span>${fmt(n)}</span>`;
  const catName = slug => t("cats")[slug] ?? slug;
  const parts = f => { const m = TYPES.exec(f.name); return m ? { main: `${f.brandName} ${m[2]}`, sub: m[1] } : { main: f.brandName, sub: f.name }; };
  const full = f => `${f.brandName} ${f.name}`;
  const defaultSku = f => {
    const cur = D.curated.find(sku => f.sizes.some(s => s.sku === sku));
    return (cur || (f.sizes.find(s => s.bestSeller && s.inStock) || f.sizes.find(s => s.inStock) || f.sizes[0]).sku);
  };
  const selSku = f => S.sel[f.id] || defaultSku(f);
  const qtyOf = sku => S.cart.find(l => l.sku === sku)?.qty || 0;
  const cartCount = () => S.cart.reduce((a, l) => a + l.qty, 0);
  const cartTotal = () => S.cart.reduce((a, l) => a + l.qty * (bySku.get(l.sku)?.s.price || 0), 0);
  const isPhone = () => innerWidth < 600;
  const inCat = (f, cat) => !cat || (cat === "kitchen" ? f.kitchen : f.category === cat);

  const PATHS = {
    search: ["M11 11m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0", "m21 21-4.3-4.3"], cart: ["M8 21m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0", "M19 21m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0", "M2 3h2l2.6 12.4a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L21 7H6"],
    menu: ["M4 7h16", "M4 12h16", "M4 17h16"], close: ["m6 6 12 12", "m18 6-12 12"], plus: ["M12 5v14", "M5 12h14"], minus: ["M5 12h14"],
    trash: ["M4 7h16", "M10 11v6", "M14 11v6", "M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12", "M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"],
    arrowRight: ["M5 12h14", "m13 5 7 7-7 7"], arrowLeft: ["M19 12H5", "m11 19-7-7 7-7"], arrowUpRight: ["M7 17 17 7", "M7 7h10v10"],
    bag: ["M4 7h16l1 14H3L4 7Z", "M8 9V6a4 4 0 0 1 8 0v3"], house: ["m3 10 9-7 9 7", "M5 9v12h14V9", "M10 21v-7h4v7"],
    store: ["M4 10v11h16V10", "M3 10l2-6h14l2 6", "M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0", "M9 21v-6h6v6"],
    chevronDown: ["m6 9 6 6 6-6"], chevronRight: ["m9 6 6 6-6 6"], chevronLeft: ["m15 6-6 6 6 6"], shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z", "m9 12 2 2 4-4"],
    truck: ["M3 6h11v9H3z", "M14 9h4l3 3v3h-7z", "M7.5 18m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0", "M17.5 18m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0"],
    mapPin: ["M20 10c0 5.5-8 12-8 12s-8-6.5-8-12a8 8 0 1 1 16 0Z", "M12 10m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0"],
    phone: ["M15.5 21A13.5 13.5 0 0 1 3 8.5 2.5 2.5 0 0 1 5.5 6h1.8a1 1 0 0 1 1 .8l.7 3a1 1 0 0 1-.5 1.1l-1.3.7a11 11 0 0 0 4.7 4.7l.7-1.3a1 1 0 0 1 1.1-.5l3 .7a1 1 0 0 1 .8 1v1.8A2.5 2.5 0 0 1 15.5 21Z"],
    mail: ["M3 6h18v12H3z", "m3 7 9 6 9-6"], package: ["M21 8 12 3 3 8v8l9 5 9-5z", "m3 8 9 5 9-5", "M12 13v8"], check: ["m5 13 4 4L19 7"],
    wallet: ["M3 7h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M3 7a2 2 0 0 1 2-2h11", "M16 13h2"], message: ["M21 12a8 8 0 0 1-11.9 7L4 20l1.1-3.9A8 8 0 1 1 21 12Z"],
    sliders: ["M4 6h10", "M18 6h2", "M4 12h4", "M12 12h8", "M4 18h12", "M20 18h0", "M16 4v4", "M10 10v4", "M18 16v4"], globe: ["M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0", "M3 12h18", "M12 3a14 14 0 0 1 0 18", "M12 3a14 14 0 0 0 0 18"],
    zoom: ["M11 11m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0", "m21 21-4.3-4.3", "M11 8v6", "M8 11h6"], copy: ["M9 9h11v11H9z", "M5 15H4V4h11v1"], alert: ["M12 9v4", "M12 17h.01", "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"], play: ["M8 5v14l11-7z"],
  };
  const I = (n, c = "ic") => n === "whatsapp"
    ? `<svg class="${c}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.05 4.91A9.82 9.82 0 0 0 12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.91-7.01ZM12.05 20.15h-.01a8.23 8.23 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.83 2.42a8.19 8.19 0 0 1 2.41 5.83c0 4.54-3.7 8.22-8.24 8.22Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.14.16-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.29Z"/></svg>`
    : `<svg class="${c}" viewBox="0 0 24 24" fill="${n === "play" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(PATHS[n] || []).map(d => `<path d="${d}"/>`).join("")}</svg>`;
  /* The site's ArrowSwap (src/components/ui/ArrowSwap.tsx): two copies of the arrow in a clipped
     box; the group travels one box, so the first arrow leaves as the second takes its place.
     The span is the hover area: the arrow plus 9px on every side. */
  const AS = (h = false) => {
    const d = h ? "M3 12H21M14 5L21 12L14 19" : "M5 19 19 5M6 5h13v13";
    return `<span class="aswap${h ? " h" : ""}" data-swap aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" focusable="false"><g><path d="${d}"/><path transform="${h ? "translate(-24 0)" : "translate(-24 24)"}" d="${d}"/></g></svg></span>`;
  };

  /* ---------- shared pieces ---------- */
  const logo = (light = false) => `<a class="logo" href="#/home" aria-label="${t("homeLabel")}"><img src="assets/s/jojo-usafi.webp" alt="" width="36" height="36"><span${light ? ' style="color:#fff"' : ""}>JOJO <i>USAFI</i></span></a>`;
  const badge = () => cartCount() ? `<span class="badge" data-badge>${cartCount()}</span>` : `<span class="badge" data-badge hidden></span>`;

  function header(opts = {}) {
    if (opts.slim) return `<header class="hdr slim">
      <a class="ibtn ibtn-soft" href="#/cart" aria-label="${t("yourCart")}">${I("arrowLeft")}</a>
      <span class="ttl">${t("checkoutTitle")}</span>
      <a class="ibtn ibtn-soft" href="#/contact" aria-label="${t("help")}">${I("message")}</a></header>`;
    const route = S.route.name;
    return `<header class="hdr">
      ${logo()}
      <button class="hsearch" data-act="open" data-ov="search" aria-label="${t("searchLabel")}">${I("search", "ic-s")}<span>${t("searchPh")}</span></button>
      <div class="hact">
        ${rsegHTML({ key: "lang", label: t("language"), act: "lang", cls: "rs-lang", value: S.lang, items: [["en", "EN", "English"], ["sw", "SW", "Kiswahili"]].map(([v, l, n]) => ({ v, label: l, attrs: ` data-l="${v}" lang="${v}" aria-label="${n}"` })) })}
        <a class="hlink" href="#/track">${I("truck", "ic-s")}${t("trackOrder")}</a>
        <button class="ibtn ibtn-soft cartbtn" data-act="open" data-ov="cart" aria-label="${t("yourCart")}">${I("bag")}${badge()}</button>
        <button class="ibtn ibtn-soft" data-act="open" data-ov="menu" aria-label="${t("menu")}">${I("menu")}</button>
      </div></header>
      <nav class="catnav" aria-label="${t("byCategory")}">${rsegHTML({ key: "catnav", nav: true, value: route === "shop" && !S.shop.q ? S.shop.cat || "" : "-", items: [null, ...CAT_ORDER].map(c => ({ v: c || "", label: c ? catName(c) : t("allProducts"), href: `#/shop${c ? `?cat=${c}` : ""}`, attrs: ` data-c="${c || ""}"` })) })}</nav>`;
  }

  function dock() {
    const r = S.route.name;
    const cur = n => (r === n ? 'aria-current="page"' : "");
    return `<nav class="dock" aria-label="Main">
      <a href="#/home" ${cur("home")}>${I("house")}<span class="lbl">${t("home")}</span></a>
      <a href="#/shop" ${r === "shop" || r === "p" ? 'aria-current="page"' : ""}>${I("store")}<span class="lbl">${t("shop")}</span></a>
      <button data-act="open" data-ov="cart">${I("cart")}<span class="lbl">${t("cart")}</span>${badge()}</button>
      <a href="#/contact" ${cur("contact")}>${I("message")}<span class="lbl">${t("help")}</span></a>
      <button data-act="open" data-ov="menu">${I("menu")}<span class="lbl">${t("menu")}</span></button></nav>`;
  }

  function footer() {
    return `<footer class="foot">
      ${logo(true)}
      <p>${t("footerBlurb")}</p>
      <nav><a href="#/shop">${t("allProducts")}${I("chevronRight", "ic-s")}</a><a href="#/track">${t("trackYour")}${I("chevronRight", "ic-s")}</a><a href="#/contact">${t("contactUs")}${I("chevronRight", "ic-s")}</a><a href="#/contact?open=returns">${t("returnsTitle")}${I("chevronRight", "ic-s")}</a></nav>
      <small>${t("rights")}</small></footer>`;
  }

  // Cards leave the cart out of the note (owner, 23 Dec): their quantity pill shows it.
  function noteFor(s, cart = true) {
    const q = qtyOf(s.sku);
    if (!s.inStock) return ["out", t("soldOut")];
    if (cart && q) return ["ok", "✓ " + t("inCart", { count: q })];
    if (s.low) return ["low", t("onlyLeft", { count: s.available })];
    return ["", ""];
  }

  /* The quantity bar = the site's card control (CardStepper in src/components/product/AddToCartControl.tsx
     and CardStepper.module.css; brain/ANIMATIONS.md "Add to cart on a product card"). One bar that stays
     mounted and never changes size or place: a 34px painted bar inside a 44px target. Closed, it is Jojo
     blue with the plus in its centre, and all of it adds. On the first add it morphs in place: the plus
     glides to the right end (300ms, cubic-bezier(.34,1.45,.64,1)) as the blue eases to the light tint
     (300ms), and after 100ms the bin and the count come in from the left (200ms). Above one, minus
     replaces the bin. At zero the bin and count fade (100ms) and slide back (160ms) while the plus
     returns to the centre and the blue fills in again. The plus keeps every point right of the bin,
     the count included, so repeated taps keep adding. syncQty() patches it in place; only the bar being
     used animates (data-motion): other copies of the same size, saved quantities and reduced motion
     change without a transition. Cards use it full width as their last row; search, Surfex and the
     Version B stand use a 120px bar, as the site does. */
  const qsLabel = (q, name) => q === 1 ? t("remove", { name }) : `${t("decrease")} · ${name}`;
  function qs(sku) {
    const { f, s } = bySku.get(sku), q = qtyOf(sku), open = q > 0, name = `${full(f)} ${s.size}`, ic = (q || 1) === 1 ? "trash" : "minus";
    return `<div class="qs" data-qs="${sku}" data-open="${open}">
      <div class="qs-in"${open ? "" : " inert"}><button class="qs-dec" type="button" data-act="dec" data-sku="${sku}" data-icon="${ic}" aria-label="${esc(qsLabel(q || 1, name))}">${I(ic, "ic-q")}</button><span class="qs-n" data-n aria-hidden="true">${q || 1}</span></div>
      <button class="qs-add" type="button" data-act="add" data-sku="${sku}"${!s.inStock || q >= s.available ? " disabled" : ""} aria-label="${esc(open ? `${t("increase")} · ${name}` : t("addAria", { name }))}"><span class="qs-pi">${I("plus", "ic-p")}</span></button>
      <span class="vh" data-nv>${t("inCart", { count: q })}</span></div>`;
  }
  function syncQty(sku, src) {
    const { f, s } = bySku.get(sku), q = qtyOf(sku), open = q > 0, name = `${full(f)} ${s.size}`;
    document.querySelectorAll(`.qs[data-qs="${sku}"]`).forEach(el => {
      const add = el.querySelector(".qs-add"), inner = el.querySelector(".qs-in"), dec = el.querySelector(".qs-dec");
      const had = el.contains(document.activeElement), was = el.dataset.open === "true";
      if (open !== was) { if (el === src && !S.reduce) el.dataset.motion = ""; else delete el.dataset.motion; }
      // Closing keeps the last number and the bin while they fade out, as the site does.
      if (open) {
        el.querySelector("[data-n]").textContent = q;
        const ic = q === 1 ? "trash" : "minus";
        if (dec.dataset.icon !== ic) { dec.dataset.icon = ic; dec.innerHTML = I(ic, "ic-q"); }
        dec.setAttribute("aria-label", qsLabel(q, name));
      }
      add.disabled = !s.inStock || q >= s.available;
      add.setAttribute("aria-label", open ? `${t("increase")} · ${name}` : t("addAria", { name }));
      el.querySelector("[data-nv]").textContent = t("inCart", { count: q });
      el.dataset.open = open; inner.inert = !open;
      // The plus stays where it is; closing takes the bin away, so its focus goes back to the plus.
      if (had && was && !open) add.focus({ preventScroll: true });
    });
  }

  /* One card per product = FamilyCard (src/components/product/FamilyCard.tsx and FamilyCard.module.css,
     approved and built 23 Dec; brain/DESIGN.md). Nothing covers the photo: a stock or best-seller tag
     takes its own column at the photo's top left and the pack sits in the rest. Below it: the name
     (small), then one row with the size on the left and the price on the right (a tiny TZS beside the
     amount), then the full-width quantity bar as the last row. Two short sizes show as chips when they
     fit; otherwise one size button opens Glide Select (fitCards()). A single size is plain text.
     Choosing a size changes the photo, the price, the tag and what the bar adds. */
  let cardSeq = 0;
  function card(f, o = {}) {
    const sku = selSku(f), s = bySku.get(sku).s, p = parts(f), [nc, nt] = noteFor(s, false);
    const name = `${full(f)} ${s.size}`, href = `#/p/${f.id}?s=${sku}`, nid = `pcn${++cardSeq}`;
    const best = o.badge && f.bestSeller && !nt;
    // A narrow card says "3 left" instead of "Only 3 left" (CSS picks one).
    const tag = nc === "low" ? `<span class="tl">${nt}</span><span class="ts">${t("leftShort", { count: s.available })}</span>` : best ? t("bestSeller") : nt;
    const pair = f.sizes.length === 2 && f.sizes.every(z => z.size.length <= 5);
    const choose = `${t("chooseSize")} · ${p.main}`;
    const chips = pair ? `<div class="sizes" role="group" aria-label="${esc(choose)}">${f.sizes.map(z => `<button class="chip${z.inStock ? "" : " out"}" type="button" data-act="size" data-f="${f.id}" data-sku="${z.sku}" aria-pressed="${z.sku === sku}" aria-label="${z.size}${z.inStock ? "" : " · " + t("soldOut")}"><span>${z.size}</span></button>`).join("")}</div>` : "";
    const size = f.sizes.length > 1 ? chips + sizePicker(f, sku, choose) : `<span class="pc-one">${s.size}</span>`;
    // A hidden copy of the family's highest price holds the amount's width, so the row never
    // changes between sizes (and the chips-or-button choice stays the same while choosing).
    const top = Math.max(...f.sizes.map(z => z.price));
    const desc = nt ? ` aria-describedby="${nid}"` : "";
    return `<article class="pc" data-card="${f.id}" data-sku="${sku}"${o.badge ? " data-bs" : ""}>
      <a class="pc-photo" href="${href}" tabindex="-1" aria-hidden="true"><span class="pc-tag" id="${nid}" data-note="${best ? "best" : nc}">${tag}</span><span class="pc-frame"><img src="${s.image}" alt="" loading="lazy"></span></a>
      <div class="pc-body">
        <a class="pc-name" href="${href}" aria-label="${esc(name)}"${desc}><b${p.main.length >= 23 ? " data-long" : ""}>${esc(p.main)}</b><span${p.main === f.brandName ? " data-essential" : ""}>${esc(p.sub)}</span></a>
        <div class="pc-det"${pair ? " data-pair" : ""}>${size}<span class="pc-amt" aria-live="polite" aria-atomic="true"><span class="price pc-w" aria-hidden="true"><span class="cur">${CUR}</span>${fmt(top)}</span>${P(s.price)}</span></div>
        ${qs(sku).replace('class="qs-add"', `class="qs-add"${desc}`)}
      </div></article>`;
  }
  /* The card's size button: a Glide Select of the family's sizes (a sold-out size carries a tag). */
  function sizePicker(f, sku, label) {
    const key = `sz-${f.id}`, opts = f.sizes.map(z => ({ v: z.sku, text: z.size, tag: z.inStock ? "" : t("soldOut") }));
    GSEL[key] = { opts, value: sku, label, mw: 186, onPick: v => { S.sel[f.id] = v; updateCards(f.id); } };
    const cur = opts.find(o => o.v === sku) || opts[0], swap = S.gsSwap === key;
    if (swap) S.gsSwap = null;
    return `<span class="gsel gsel-sz"><button class="gsel-t" type="button" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(label)} · ${esc(cur.text)}${cur.tag ? " · " + esc(cur.tag) : ""}" data-act="gsel" data-key="${key}">
      <span class="gsel-w">${opts.map(o => `<span class="gsel-r" aria-hidden="true">${esc(o.text)}</span>`).join("")}<span class="gsel-l"${swap ? " data-swap" : ""}>${esc(cur.text)}</span></span>${I("chevronDown", "gsel-c")}</button></span>`;
  }
  /* Chips or the size button (FamilyCard): two short sizes show as chips when both fit beside the
     family's widest price with 4px to spare; otherwise the card shows one size button. Measured on
     every card as it appears and whenever its width changes (a new number per row, a turned
     tablet), before the frame is drawn. */
  function fitCards(scope = document) {
    const dets = scope.matches?.(".pc-det[data-pair]") ? [scope] : [...scope.querySelectorAll(".pc-det[data-pair]")];
    for (const det of dets) {
      const w = det.clientWidth; if (!w) continue;
      const fit = det.querySelector(".sizes").scrollWidth + 4 + det.querySelector(".pc-amt").offsetWidth <= w ? "chips" : "pick";
      if (det.dataset.fit !== fit) det.dataset.fit = fit;
    }
  }
  const fitObs = new ResizeObserver(es => { for (const e of es) { if (e.target.isConnected) fitCards(e.target); else fitObs.unobserve(e.target); } });
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) (n.matches(".pc-det[data-pair]") ? [n] : n.querySelectorAll(".pc-det[data-pair]")).forEach(d => { fitCards(d); fitObs.observe(d); }); }).observe(document.documentElement, { childList: true, subtree: true });
  document.fonts?.ready.then(() => fitCards());

  function rail(fams, o = {}) {
    return `<ul class="rail" data-rail data-drag aria-label="${esc(o.label || "")}">${fams.map(f => `<li>${card(f, o)}</li>`).join("")}</ul>${o.bar ? `<div class="sbar" data-sbar aria-hidden="true"><i></i></div>` : ""}`;
  }

  /* Shop By Need line patterns, ported from src/components/home/NeedMotif.tsx (640 × 640 drawing,
     2px round-capped lines, light fills). Vehicle Care had none on the site: a new drawing in the
     same linework (a tyre with tread, a rim with five spoke slots, speed lines and shine glints). */
  const glint = (x, y, size) => `<path transform="translate(${x} ${y}) scale(${size / 20})" fill="currentColor" stroke="none" d="M0-20Q2-2 16 0Q2 2 0 20Q-2 2-16 0Q-2-2 0-20Z"/>`;
  const citrus = (x, y, r) => `<g transform="translate(${x} ${y}) scale(${r / 100})"><circle r="100"/><circle r="92"/>${Array.from({ length: 9 }, (_, i) => `<path transform="rotate(${i * 40 + 8})" d="M-4-15Q0-6 4-15L26-76Q28-82 21-84A86 86 0 0 0-21-84Q-28-82-26-76Z" fill="currentColor" fill-opacity=".14"/>`).join("")}</g>`;
  const MOTIF = {
    laundry: Array.from({ length: 10 }, (_, i) => `<path transform="translate(0 ${i * 15})" d="M-30 ${140 + i * 9} C160 ${-30 + i * 6} 370 ${640 - i * 28} 685 ${192 - i * 4}"/>`).join("") + `<path d="M0 436Q130 555 320 458T665 485"/>`,
    kitchen: citrus(147, 193, 125) + citrus(520, 422, 102) + `<circle cx="534" cy="210" r="14"/><circle cx="568" cy="174" r="6"/><circle cx="96" cy="373" r="8"/>`,
    washroom: `<g transform="rotate(-12 320 320)">${Array.from({ length: 64 }, (_, i) => `<rect x="${i % 8 * 80}" y="${Math.floor(i / 8) * 80}" width="75" height="75" rx="10" fill="currentColor" fill-opacity="${i % 7 === 0 ? ".32" : ".04"}"/>`).join("")}</g>` + glint(103, 202, 23) + glint(537, 374, 17),
    housekeeping: Array.from({ length: 5 }, (_, i) => `<ellipse cx="320" cy="278" rx="${328 - i * 15}" ry="${154 - i * 9}" transform="rotate(${-26 + i * 2} 320 278)"/>`).join("") + glint(139, 134, 34) + glint(181, 101, 13) + glint(583, 379, 24) + glint(567, 422, 10),
    personal: [[88, 320, 60], [148, 176, 31], [78, 223, 13], [177, 426, 46], [525, 210, 78], [573, 334, 20], [507, 397, 36], [128, 477, 11], [501, 91, 11]].map(([x, y, r]) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="currentColor" fill-opacity=".12"/><path d="M${-r * .78} 0A${r * .78} ${r * .78} 0 0 1 0 ${-r * .78}" stroke-width="4"/></g>`).join(""),
    vehicle: `<g transform="translate(430 372)"><circle r="176"/><circle r="160"/>${Array.from({ length: 30 }, (_, i) => `<path transform="rotate(${i * 12})" d="M0-162V-174"/>`).join("")}<circle r="108"/><circle r="26" fill="currentColor" fill-opacity=".14"/>${Array.from({ length: 5 }, (_, i) => `<path transform="rotate(${i * 72 + 18})" d="M-9-40Q0-44 9-40L20-84Q21-90 15-91A92 92 0 0 0-15-91Q-21-90-20-84Z" fill="currentColor" fill-opacity=".14"/>`).join("")}</g>`
      + `<path d="M24 300H196"/><path d="M64 344H220"/><path d="M8 388H204"/><path d="M76 432H218"/><circle cx="96" cy="214" r="12"/><circle cx="128" cy="246" r="6"/>` + glint(150, 158, 28) + glint(214, 110, 12) + glint(604, 140, 16),
  };
  // The clip layer keeps the enlarged drawing from adding any overflow to its tile or card.
  const motif = k => `<span class="mclip" aria-hidden="true"><svg class="motif" viewBox="0 0 640 640" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" focusable="false">${MOTIF[k] || ""}</svg></span>`;

  /* Category tiles = src/components/ui/CategoryTile (owner, 23 Dec: "brighter, like the desktop
     slides"). The slide's blue gradient, the theme's accent glow and its drawing cropped to one
     clear motif (CATEGORY_TILE_CROPS), ArrowSwap top-left, the name in white. No product photo. */
  const CROPS = { laundry: "150 150 340 340", kitchen: "2 48 290 290", washroom: "300 160 320 320", housekeeping: "40 34 330 330", personal: "14 132 300 300", vehicle: "196 140 456 456" };
  function tiles(cls = "tiles") {
    return `<div class="${cls}">${CAT_ORDER.map(c => { const k = TILE[c]; return `<a class="tile tile-${k}" href="#/shop?cat=${c}" data-swaphost><span class="tart" aria-hidden="true"><svg class="tmotif" viewBox="${CROPS[k]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" focusable="false">${MOTIF[k]}</svg></span>${AS()}<span class="lbl">${catName(c)}</span></a>`; }).join("")}</div>`;
  }

  /* ---------- Home ---------- */
  /* Hero: the approved scene (panorama + separate cut-outs on its pedestals) with the copy kept
     clear of every bottle and the arch. The cut-outs are the links; no arrow circles.
     Price tags sit on the pedestal fronts (Version A only: Version B lists the prices below). */
  function hero(b) {
    // [key, sku, cut-out, pedestal-front centre x %, y % of the panorama]
    const stand = [["softi", "EP09-A07", "softi-500ml.webp", 52.1, 82.4], ["multix", "EP01-A02", "multix-5l.webp", 62.5, 75], ["ozone", "EP05-A03", "ozone-15l.webp", 74.9, 77.6]];
    return `<section class="hero ${b ? "hero-b" : ""}" aria-labelledby="hero-t">
      <div class="hero-copy">
        <p class="eyebrow">${t("heroLabel")}</p>
        <h1 class="h-hero" id="hero-t">${t("heroLines")[0]} <span>${t("heroLines")[1]}</span></h1>
        <p class="hero-lede">${t("heroBody")}</p>
        <div class="actions"><a class="btn btn-p btn-hero" href="#/shop">${t("shopAll")}${I("arrowRight", "ic-s")}</a><a class="tlink hero-alt" href="#categories">${t("byCategory")}${I("arrowUpRight", "ic-s")}</a></div>
      </div>
      <div class="hero-stage"><div class="hero-canvas"><img class="bg" src="assets/s/showroom-panorama.webp" alt="" fetchpriority="high">
        ${stand.map(([k, sku, img]) => { const { f, s } = bySku.get(sku); return `<a class="stand stand-${k}" href="#/p/${f.id}?s=${sku}" aria-label="${t("viewProduct")} · ${esc(full(f))} · ${s.size} · ${CUR} ${fmt(s.price)}" data-swaphost><img src="assets/s/${img}" alt=""><span class="stand-cue" aria-hidden="true"><span>${t("viewProduct")}</span>${AS()}</span></a>`; }).join("")}
        ${b ? "" : stand.map(([k, sku, , x, y]) => { const { f, s } = bySku.get(sku); return `<a class="ptag ptag-${k}" style="left:${x}%;top:${y}%" href="#/p/${f.id}?s=${sku}" tabindex="-1" aria-hidden="true"><span class="cur">${CUR}</span>${fmt(s.price)}</a>`; }).join("")}
      </div></div></section>`;
  }
  function standStrip() {
    return `<section class="stand-strip" aria-label="${t("onStand")}"><span class="sk">${t("onStand")}</span>${D.stand.map(sku => { const { f, s } = bySku.get(sku); return `<div class="mini"><span class="nm">${esc(f.brandName)} · ${s.size}</span><div class="row">${P(s.price)}${qs(sku)}</div></div>`; }).join("")}</section>`;
  }
  const curated = () => D.curated.map(sku => bySku.get(sku)?.f).filter(Boolean);
  const shelfSec = () => `<section class="sec" aria-labelledby="shelf-t"><div class="wrap sec-h"><h2 class="h-sec" id="shelf-t">${t("featuredTitle")}</h2><a class="tlink" href="#/shop">${t("viewAll")}${I("arrowRight", "ic-s")}</a></div>${rail(curated(), { label: t("featuredTitle"), bar: true })}</section>`;
  const tilesSec = () => `<section class="sec" id="categories" aria-labelledby="cat-t"><div class="wrap"><div class="sec-h"><h2 class="h-sec" id="cat-t">${t("byCategory")}</h2></div>${tiles()}</div></section>`;
  function needsSec() {
    const cards = t("needCards");
    return `<section class="sec needs-sec" aria-labelledby="need-t"><div class="wrap sec-h"><div><h2 class="h-sec" id="need-t">${t("needs")}</h2><p class="t14 muted">${t("needsTitle")}</p></div></div>
      <ul class="rail needs" data-rail data-drag data-dots="need" aria-label="${t("needs")}">${cards.map(([k, slug, title, brands, cta], i) => `<li><a class="need need-${k}" href="#/shop?cat=${slug}" aria-label="${esc(title)} · ${esc(cta)}" data-swaphost>
        <span class="nk"><i>${catName(slug)}</i><span>${String(i + 1).padStart(2, "0")} / 05</span></span><h3>${title}</h3><p>${brands}</p><span class="cta">${cta}${AS(true)}</span><span class="pic">${motif(k)}<img src="assets/s/needs/${k}-720.webp" alt="" loading="lazy"></span></a></li>`).join("")}</ul>
      <div class="dots" data-dotsfor="need">${cards.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div></section>${needsPC(cards)}`;
  }
  /* Shop By Need on a PC (brain/ANIMATIONS.md: "I love the animation." Do not change on PC):
     the live site's scroll-driven slides (NeedCarousel.tsx, need-carousel.css). The section holds
     the screen while the page scrolls one step (clamp(300px, 55svh, 620px)) per need; halfway
     between two stops the next becomes current. Its background cross-fades (500ms); the copy rises
     from 36px and the photo turns in from the side in 3D (640ms, cubic-bezier(.2,.7,.2,1); the
     outgoing ones leave in 160-340ms). The bars and arrows scroll to a need. Phones and tablets
     keep the swipe row, which never holds the scroll. Reduced motion: no hold, no movement. */
  function needsPC(cards) {
    const n = cards.length, nn = String(n).padStart(2, "0");
    return `<section class="npc" data-npc style="--steps:${n - 1}" aria-labelledby="npc-t"><div class="np-pin"><div class="np-layout">
      <h2 class="vh" id="npc-t">${t("needs")}</h2>
      <div class="np-stage">${cards.map(([k, slug, title, brands, cta], i) => `<div class="np-slide" role="group" aria-label="${i + 1} / ${n}" aria-hidden="${i !== 0}" style="--offset:${Math.sign(i)}"${i ? " inert" : ""}><a class="np-card np-${k}" href="#/shop?cat=${slug}" data-swaphost>
        <span class="np-copy"><span class="np-head"><span>${catName(slug)}</span><span>${String(i + 1).padStart(2, "0")} / ${nn}</span></span><span class="np-h">${title}</span><span class="np-p">${brands}</span><span class="np-cta">${cta}${AS(true)}</span></span>
        <span class="np-pic">${motif(k)}<img src="assets/s/needs/${k}-720.webp" alt="" loading="lazy"></span></a></div>`).join("")}</div>
      <div class="np-controls"><button class="np-step" data-np="-1" aria-label="${t("prevPageAria")}">${I("chevronLeft", "ic-s")}</button><div class="np-bars">${cards.map(([, slug], i) => `<button data-np-i="${i}" aria-label="${catName(slug)}"${i ? "" : ' aria-current="true"'}></button>`).join("")}</div><button class="np-step" data-np="1" aria-label="${t("nextPageAria")}">${I("chevronRight", "ic-s")}</button></div>
    </div></div></section>`;
  }
  function needsPin() {
    const sec = root.querySelector("[data-npc]"); if (!sec) return;
    const pc = matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches;
    sec.dataset.pin = pc && innerHeight >= 680 && !S.reduce;
    const slides = [...sec.querySelectorAll(".np-slide")], bars = [...sec.querySelectorAll("[data-np-i]")], n = slides.length;
    let active = 0;
    const set = i => {
      if (i === active) return; active = i;
      slides.forEach((s, j) => { s.setAttribute("aria-hidden", j !== i); s.inert = j !== i; s.style.setProperty("--offset", Math.sign(j - i)); });
      bars.forEach((b, j) => j === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
      sec.querySelectorAll("[data-np]").forEach(b => b.setAttribute("aria-disabled", (+b.dataset.np < 0 ? i === 0 : i === n - 1)));
    };
    const range = () => { const pin = sec.firstElementChild, dist = sec.offsetHeight - pin.offsetHeight; return dist > 0 ? { top: sec.getBoundingClientRect().top - parseFloat(getComputedStyle(pin).top), dist } : null; };
    let f = 0;
    const update = () => { f = 0; if (!sec.isConnected) return removeEventListener("scroll", req); const r = range(); if (r && sec.dataset.pin === "true") set(Math.round(Math.max(0, Math.min(1, -r.top / r.dist)) * (n - 1))); };
    const req = () => { if (!f) f = requestAnimationFrame(update); };
    addEventListener("scroll", req, { passive: true });
    const to = i => { i = Math.max(0, Math.min(n - 1, i)); const r = range(); if (sec.dataset.pin === "true" && r) scrollBy({ top: r.top + r.dist * i / (n - 1), behavior: "smooth" }); else set(i); };
    sec.querySelectorAll("[data-np]").forEach(b => b.addEventListener("click", () => to(active + +b.dataset.np)));
    bars.forEach((b, j) => b.addEventListener("click", () => to(j)));
    sec.querySelectorAll("[data-np]")[0].setAttribute("aria-disabled", "true");
    update();
  }
  /* Brand logos = React Bits Logo Loop (src/components/ui/LogoLoop.tsx, as home/LogoLoop.tsx sets
     it up): one continuous track at 80px a second; on hover or focus it eases to a stop (and back)
     over about a quarter second; the hovered logo grows to 1.2× (300ms); the ends fade out; it can
     be dragged. No playback button. Reduced motion: it does not travel, but can still be dragged. */
  function logosSec() {
    const names = ["multix", "chap-chap", "ozone", "tashu", "quack", "softi", "win", "oxy", "krystal", "greez-off", "zero-stain", "drainex", "flax", "surfex", "zaptic", "simba", "soapy-soaker", "bubbles", "wow", "lumira"];
    const row = (copy) => names.map(n => `<a href="#/shop?brand=${n}" aria-label="${n}"${copy ? ' tabindex="-1" aria-hidden="true"' : ""}><img src="assets/s/${n}.webp" alt="${copy ? "" : n}" loading="lazy" draggable="false"></a>`).join("");
    return `<section class="logos sec" aria-label="${t("brandFamily")}"><span class="k">${t("brandFamily")}</span><div class="loop-strip" data-loop><div class="loop">${row(false)}${row(true)}</div></div></section>`;
  }
  function logoLoop() {
    const strip = root.querySelector("[data-loop]"); if (!strip) return;
    const track = strip.firstElementChild;
    const st = { x: 0, v: 0, held: false, drag: null, moved: false, last: performance.now() };
    const half = () => track.scrollWidth / 2;
    const hold = on => { st.held = on; };
    strip.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") hold(true); });
    strip.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") hold(false); });
    strip.addEventListener("focusin", () => hold(true));
    strip.addEventListener("focusout", () => hold(false));
    // A drag moves the track; the pointer is captured only once it really moves, so a tap still
    // reaches the logo's link.
    strip.addEventListener("pointerdown", e => { if (e.button) return; st.drag = { id: e.pointerId, x0: e.clientX, from: st.x }; st.moved = false; });
    strip.addEventListener("pointermove", e => { const d = st.drag; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x0; if (!st.moved && Math.abs(dx) > 4) { st.moved = true; strip.dataset.dragging = ""; try { strip.setPointerCapture(e.pointerId); } catch {} } if (st.moved) st.x = d.from + dx; });
    const release = e => { if (st.drag && e.pointerId === st.drag.id) { st.drag = null; delete strip.dataset.dragging; } };
    strip.addEventListener("pointerup", release); strip.addEventListener("pointercancel", release); strip.addEventListener("lostpointercapture", release);
    strip.addEventListener("click", e => { if (st.moved) { e.preventDefault(); e.stopPropagation(); st.moved = false; } }, true);
    const frame = now => {
      if (!strip.isConnected) return;
      const dt = Math.min(.05, (now - st.last) / 1000); st.last = now;
      const target = S.reduce || st.held || st.drag ? 0 : -80;
      st.v += (target - st.v) * (1 - Math.exp(-dt / .25));
      if (!st.drag) st.x += st.v * dt;
      const w = half(); if (w) { st.x %= w; if (st.x > 0) st.x -= w; }
      track.style.transform = `translate3d(${st.x.toFixed(2)}px, 0, 0)`;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  function surfexSec() {
    const { f, s } = bySku.get("EP18-A07") || {};
    return `<section class="sec" aria-labelledby="sx-t"><div class="wrap two"><div><h2 class="h-sec" id="sx-t" style="margin-bottom:12px">${t("surfexTitle")}</h2>
      <button class="video" data-act="video" aria-label="${t("playVideo")} · ${t("surfexVideo")}"><img src="assets/s/surfex-poster.webp" alt="" loading="lazy"><span class="play">${I("play", "ic-s")}${t("playVideo")}</span></button></div>
      <div><p class="t16" style="margin-top:14px">${t("surfexBody")}</p>
      ${f ? `<div class="box" style="margin-top:14px"><div class="lrow sxrow"><img src="${s.image}" alt="" style="width:44px;height:56px;object-fit:contain"><div class="tx"><b>${esc(full(f))}</b><span>${s.size}</span><div class="buy">${P(s.price)}${qs(s.sku)}</div></div></div></div>` : ""}
      </div></div></section>`;
  }
  const stepsSec = () => `<section class="sec" aria-labelledby="st-t"><div class="wrap"><h2 class="h-sec" id="st-t" style="margin-bottom:12px">${t("ordering")}</h2><ol class="box steps-list" style="list-style:none;margin:0">${t("steps").map(([a, b], i) => `<li class="lrow"><span class="num">${i + 1}</span><div class="tx"><b>${a}</b><span>${b}</span></div></li>`).join("")}</ol></div></section>`;

  function homeScreen() {
    const b = S.top === "b";
    return `<div class="ann" role="note"><b data-ann>${t("announcements")[S.annIdx % 2]}</b></div>${header()}
      <main class="page enter" id="main">${hero(b)}${b ? standStrip() + tilesSec() + shelfSec() : shelfSec() + tilesSec()}${needsSec()}${logosSec()}${surfexSec()}${stepsSec()}${footer()}</main>`;
  }

  /* ---------- Shop ---------- */
  function shopList(sh = S.shop) {
    let list = FAMS.filter(f => inCat(f, sh.cat) && (!sh.brands.length || sh.brands.includes(f.brand)));
    if (sh.q) { const q = sh.q.toLowerCase(); list = list.filter(f => `${full(f)} ${catName(f.category)} ${f.sizes.map(s => s.size).join(" ")}`.toLowerCase().includes(q)); }
    const price = f => bySku.get(selSku(f)).s.price;
    if (sh.sort === "best") list.sort((a, b) => (b.bestSeller - a.bestSeller) || a.order - b.order);
    if (sh.sort === "low") list.sort((a, b) => price(a) - price(b));
    if (sh.sort === "high") list.sort((a, b) => price(b) - price(a));
    if (sh.sort === "az") list.sort((a, b) => full(a).localeCompare(full(b)));
    return list;
  }
  /* ---------- Shop paging ----------
     A range ("1–12 of 48"), products per page (12 / 24 / 48), products per row (phones 1-3,
     tablets 2-4, laptops 3-5), a compact pager at the top and a full one at the bottom.
     Remembered across visits; filtering, sorting and searching return to page 1. */
  const PER = [12, 24, 48];
  const DENS = { phone: [1, 2, 3], tablet: [2, 3, 4], laptop: [3, 4, 5] };
  const devClass = () => innerWidth < 600 ? "phone" : innerWidth < 1280 ? "tablet" : "laptop";
  const rowChoices = () => innerWidth < 360 ? [1, 2] : DENS[devClass()];
  const dens = () => { const c = devClass(), v = S.view.dens[c]; return rowChoices().includes(v) ? v : c === "phone" ? 2 : c === "laptop" ? 4 : innerWidth >= 1000 ? 4 : 3; };
  function pageInfo(total) {
    const per = S.view.per, pages = Math.max(1, Math.ceil(total / per));
    const page = S.shop.page = Math.min(Math.max(1, S.shop.page || 1), pages);
    return { per, total, pages, page, from: total ? (page - 1) * per + 1 : 0, to: Math.min(total, page * per) };
  }
  const pageNums = (page, pages) => {
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
    const keep = [...new Set([1, 2, page - 1, page, page + 1, pages - 1, pages])].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b);
    return keep.flatMap((n, i) => i && n - keep[i - 1] > 1 ? ["…", n] : [n]);
  };
  /* Grid density icons: n columns of cells in two rows (1 = a list). */
  const densIcon = n => { const g = 2, w = (20 - g * (n - 1)) / n; let r = ""; for (let row = 0; row < 2; row++) for (let c = 0; c < n; c++) r += `<rect x="${2 + c * (w + g)}" y="${3 + row * 10}" width="${w}" height="8" rx="1.6"/>`; return `<svg class="ic-s" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${r}</svg>`; };
  // "1–12 of 48". The word between the range and the total is its own span, so a narrow phone
  // can show the owner's short form "1–12 / 48" (the word stays for screen readers).
  const rangeTxt = (pi, k) => {
    const [head, tail] = t("rangeOf").split("{total}");
    const [lead, word] = head.split("{to}");
    return `${lead.replace("{from}", `<b data-roll="${k}from">${pi.from}</b>`)}<b data-roll="${k}to">${pi.to}</b><span class="r-of">${word}</span><span class="r-slash" aria-hidden="true">/</span><b>${pi.total}</b>${tail}`;
  };
  const stepBtn = (pi, d, cls = "ibtn ibtn-soft", label = false) => { const p = pi.page + d, off = p < 1 || p > pi.pages; return `<button class="${cls}" data-act="page" data-p="${p}" data-step="${d}" ${off ? "disabled" : ""} aria-label="${t(d < 0 ? "prevPageAria" : "nextPageAria")}">${d < 0 ? I("chevronLeft", "ic-s") : ""}${label ? `<span class="pg-txt">${t(d < 0 ? "prevPage" : "nextPage")}</span>` : ""}${d > 0 ? I("chevronRight", "ic-s") : ""}</button>`; };
  /* ---------- Lattice Loader: page and button loading (brain/ANIMATIONS.md) ----------
     = src/components/ui/LatticeLoader.tsx via Loader.tsx InlineLoader: the 3×3 "orbit" (square
     cells; centre empty), each cell lighting in turn on an 864ms loop. Centred over the label it
     replaces, so a button never changes size. Reduced motion: still, at 65%. */
  const LATT = [0, 1, 2, 7, null, 3, 6, 5, 4];
  const latt = (size = "s") => `<span class="latt latt-${size}" aria-hidden="true">${LATT.map(u => u === null ? "<i data-hole></i>" : `<i style="animation-delay:${u * 108}ms"></i>`).join("")}</span>`;
  /* PendingContent: the label stays in place (invisible) while the loader sits over it. */
  function pending(el, ms, then) {
    if (!el || el.dataset.pending) return;
    const cs = getComputedStyle(el), c = cs.color;
    if (cs.position === "static") el.style.position = "relative"; // the loader centres on the button itself
    el.dataset.pending = ""; el.setAttribute("aria-busy", "true");
    el.insertAdjacentHTML("beforeend", `<span class="pend" style="color:${c}">${latt()}</span>`);
    setTimeout(() => { delete el.dataset.pending; el.removeAttribute("aria-busy"); el.querySelector(":scope > .pend")?.remove(); then?.(); }, ms);
  }

  /* ---------- Rubber Segment: filters and either/or choices (brain/ANIMATIONS.md) ----------
     = src/components/ui/RubberSegment.tsx (adapted from React Bits Rubber Segment), as the shop's
     category tabs use it (FilterTabs, size "lg": a 50px track, 3px inset, 10px corners). The choice
     is a solid thumb drawn over the row (a clipped copy of the labels, light on blue). Choosing
     another stretches the thumb across both (190ms, cubic-bezier(.23,1,.32,1)); 150ms in, the
     leading edge springs onto the new item (300ms) while the trailing edge squashes 3px past it
     and settles (160ms). Arrow keys move the choice. Reduced motion: it jumps. */
  const bezier = (x1, y1, x2, y2) => { const B = (t, a, b) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3; return p => { let lo = 0, hi = 1, t = p; for (let i = 0; i < 22; i++) { t = (lo + hi) / 2; if (B(t, x1, x2) < p) lo = t; else hi = t; } return B(t, y1, y2); }; };
  const EASE_OUT = bezier(.23, 1, .32, 1);
  // A critically damped spring that settles in `ms` (motion's { type: "spring", bounce: 0 }).
  const spring = ms => { const w = 2 * Math.PI / (ms / 1000), f = p => { const t = p * ms / 1000; return 1 - (1 + w * t) * Math.exp(-w * t); }, end = f(1); return p => f(p) / end; };
  function rsegHTML({ key, items, value, label, act, nav = false, cls = "" }) {
    const at = items.findIndex(i => i.v === value);
    const open = (it, i) => nav ? `<a class="rs-i" href="${it.href}" data-rs-i="${i}"${i === at ? ' aria-current="page"' : ""}${it.attrs || ""}>`
      : `<button class="rs-i" type="button" role="radio" aria-checked="${i === at}" tabindex="${i === at || (at < 0 && !i) ? 0 : -1}" data-act="${act}" data-rs-i="${i}"${it.attrs || ""}>`;
    return `<div class="rs ${cls}"${nav ? "" : ` role="radiogroup" aria-label="${esc(label)}"`} data-rs="${key}" data-at="${at}">${items.map((it, i) => `${open(it, i)}<span class="rs-l">${it.label}</span></${nav ? "a" : "button"}>`).join("")}<span class="rs-thumb" aria-hidden="true">${items.map(it => `<span class="rs-i rs-copy"><span class="rs-l">${it.label}</span></span>`).join("")}</span></div>`;
  }
  function rsMeasure(seg) {
    const st = seg._rs ||= { L: 0, R: 0, anim: {}, gen: 0, raf: 0 };
    const box = seg.getBoundingClientRect(), inset = parseFloat(getComputedStyle(seg).paddingLeft) || 0, border = seg.clientLeft;
    st.inset = inset; st.w = seg.clientWidth - inset * 2; st.rad = Math.max(0, Math.min(999, parseFloat(getComputedStyle(seg).borderTopLeftRadius) || 10) - inset);
    st.slots = [...seg.querySelectorAll(":scope > .rs-i")].map(el => { const r = el.getBoundingClientRect(); return { l: r.left - box.left - border - inset, r: r.right - box.left - border - inset }; });
    const s = st.slots[+seg.dataset.at];
    st.gen++; st.anim = {};
    if (s) { st.L = s.l; st.R = s.r; } else { st.L = st.R = 0; }
    rsClip(seg);
  }
  function rsClip(seg) {
    const st = seg._rs, th = seg.querySelector(".rs-thumb"); if (!th) return;
    th.style.clipPath = st.R - st.L < 1 ? "inset(0 100% 0 0)" : `inset(0 ${Math.max(0, st.w - st.R).toFixed(2)}px 0 ${Math.max(0, st.L).toFixed(2)}px round ${st.rad}px)`;
  }
  function rsEdge(seg, k, to, ms, ease, gen, done) {
    const st = seg._rs;
    st.anim[k] = { from: st[k], to, t0: performance.now(), ms, ease, gen, done };
    if (st.raf) return;
    const step = now => {
      st.raf = 0;
      for (const e of ["L", "R"]) {
        const a = st.anim[e]; if (!a) continue;
        if (a.gen !== st.gen) { st.anim[e] = null; continue; }
        const p = Math.min(1, (now - a.t0) / a.ms); st[e] = a.from + (a.to - a.from) * a.ease(p);
        if (p >= 1) { st.anim[e] = null; a.done?.(); }
      }
      rsClip(seg);
      if (st.anim.L || st.anim.R) st.raf = requestAnimationFrame(step);
    };
    st.raf = requestAnimationFrame(step);
  }
  /* Move the choice to item `to` (and update its radios or links). */
  function rsTravel(seg, to) {
    if (!seg._rs) rsMeasure(seg);
    const st = seg._rs, from = +seg.dataset.at, a = st.slots[from], b = st.slots[to];
    seg.dataset.at = to;
    seg.querySelectorAll(":scope > .rs-i").forEach((el, i) => { if (el.matches("[role=radio]")) { el.setAttribute("aria-checked", i === to); el.tabIndex = i === to ? 0 : -1; } else if (i === to) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current"); });
    rsReveal(seg);
    if (!b) return;
    const gen = ++st.gen;
    if (S.reduce || !a || from === to) { st.anim = {}; st.L = b.l; st.R = b.r; rsClip(seg); return; }
    const dir = Math.sign((b.l + b.r) / 2 - (a.l + a.r) / 2) || 1;
    rsEdge(seg, "L", Math.min(a.l, b.l), 190, EASE_OUT, gen);
    rsEdge(seg, "R", Math.max(a.r, b.r), 190, EASE_OUT, gen);
    setTimeout(() => {
      if (st.gen !== gen) return;
      const [lead, leadTo, trail, trailTo] = dir > 0 ? ["R", b.r, "L", b.l] : ["L", b.l, "R", b.r];
      rsEdge(seg, lead, leadTo, 300, spring(300), gen);
      rsEdge(seg, trail, trailTo + dir * 3, 300, spring(300), gen, () => rsEdge(seg, trail, trailTo, 160, spring(160), gen));
    }, 150);
  }
  /* A strip that scrolls sideways keeps the choice in view (FilterTabs), never scrolling the page. */
  function rsReveal(seg) {
    const strip = seg.parentElement; if (!strip || strip.scrollWidth <= strip.clientWidth) return;
    const item = seg.querySelectorAll(":scope > .rs-i")[+seg.dataset.at]; if (!item) return;
    // Clear of the strip's faded end too (the shop's category strip fades its last 15%).
    const b = strip.getBoundingClientRect(), r = item.getBoundingClientRect(), inset = 8, end = strip.matches(".cats") ? strip.clientWidth * .15 + 8 : inset;
    if (r.left < b.left + inset) strip.scrollLeft += Math.floor(r.left - b.left - inset);
    else if (r.right > b.right - end) strip.scrollLeft += Math.ceil(r.right - b.right + end);
  }
  /* The loader over the chosen item (and its copy in the thumb) while its results load. */
  function rsPending(seg, i, ms, then) {
    const items = [seg.querySelectorAll(":scope > .rs-i")[i], seg.querySelectorAll(".rs-copy")[i]].filter(Boolean);
    items.forEach(el => { el.dataset.pending = ""; el.insertAdjacentHTML("beforeend", `<span class="pend">${latt()}</span>`); });
    seg.setAttribute("aria-busy", "true");
    setTimeout(() => { items.forEach(el => { delete el.dataset.pending; el.querySelector(":scope > .pend")?.remove(); }); seg.removeAttribute("aria-busy"); then?.(); }, ms);
  }
  addEventListener("resize", () => document.querySelectorAll("[data-rs]").forEach(rsMeasure));

  /* ---------- Glide Select: every dropdown (brain/ANIMATIONS.md) ----------
     = src/components/ui/GlideSelect.tsx + GlideSelect.css (adapted from React Bits Glide Select),
     as the shop uses it (size "shop"): a 44px pill trigger and 44px rows. The menu opens from its
     corner in 180ms and closes in 120ms; the highlight glides between rows in 220ms; a tick marks
     the chosen row; the chevron turns (200ms); a changed label settles in 160ms; rows rise in over
     380ms, 22ms apart (AnimatedList). The menu is fixed to the screen, flips above the trigger when
     there is more room there, keeps clear of the header, the sticky bars and the bottom bar, and the
     page behind stays still while it is open. Keyboard: Enter, Space, arrows, Home, End, Escape,
     Tab and typing. Reduced motion: no movement. */
  const GSEL = {};        // key -> { opts: [{ v, text, short }], value, label, onPick }
  let gs = null;          // the open one
  let gsKeyOpen = false;  // a key opened it: ignore the click the same key produces
  const LIST_SPRING = "linear(0, 0.0603, 0.2033, 0.3821, 0.5633, 0.7258, 0.8584, 0.9574, 1.0242, 1.0634, 1.0809, 1.0828, 1.0747, 1.0613, 1.046, 1.0313, 1.0186, 1.0085, 1.0012, 0.9965, 0.994, 0.9931, 0.9933, 0.9941, 0.9953, 0.9966, 0.9978, 0.9988, 1)";
  function gselHTML(key, opts, value, label, onPick) {
    GSEL[key] = { opts, value, label, onPick };
    const cur = opts.find(o => o.v === value) || opts[0], swap = S.gsSwap === key;
    if (swap) S.gsSwap = null;
    const shown = o => esc(o.short ?? o.text);
    // The hidden copies of every label hold the trigger at its widest, so it never changes width.
    return `<span class="gsel" data-gsel="${key}"><button class="gsel-t" type="button" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(label)}, ${esc(cur.text)}" data-act="gsel" data-key="${key}" data-${key}>
      <span class="gsel-w">${opts.map(o => `<span class="gsel-r" aria-hidden="true">${shown(o)}</span>`).join("")}<span class="gsel-l"${swap ? " data-swap" : ""}>${shown(cur)}</span></span>${I("chevronDown", "gsel-c")}</button></span>`;
  }
  function gselOpen(trigger, last = false) {
    const cfg = GSEL[trigger.dataset.key]; if (!cfg) return;
    gselClose(true);
    const sel = cfg.opts.findIndex(o => o.v === cfg.value), id = `gsl-${trigger.dataset.key}`;
    const menu = document.createElement("div");
    menu.className = "gsel-menu"; menu.dataset.state = "open";
    menu.innerHTML = `<div class="gsel-list" role="listbox" id="${id}" aria-label="${esc(cfg.label)}"><span class="gsel-pill" aria-hidden="true"></span>${cfg.opts.map((o, i) => `<div class="gsel-o" role="option" id="${id}-${i}" data-act="gpick" data-i="${i}" aria-selected="${i === sel}"><span class="gsel-n">${esc(o.text)}</span>${o.tag ? `<span class="gsel-tag">${esc(o.tag)}</span>` : ""}${I("check", `gsel-k${i === sel ? "" : " off"}`)}</div>`).join("")}</div>`;
    document.body.append(menu);
    // Keep focus on the trigger (the list is driven by aria-activedescendant).
    menu.addEventListener("mousedown", e => e.preventDefault());
    menu.addEventListener("pointermove", e => { if (e.pointerType === "touch") return; const o = e.target.closest(".gsel-o"); if (o && gs && +o.dataset.i !== gs.active) gselActive(+o.dataset.i); });
    gs = { key: trigger.dataset.key, trigger, menu, list: menu.firstElementChild, cfg, sel, active: sel >= 0 ? sel : last ? cfg.opts.length - 1 : 0 };
    trigger.setAttribute("aria-expanded", "true"); trigger.setAttribute("aria-controls", id);
    lock(true);
    gselPlace(); gselActive(gs.active, true);
    if (!S.reduce) [...gs.list.querySelectorAll(".gsel-o")].forEach((r, i) => r.animate([{ opacity: 0, transform: "translate3d(0, 14px, 0) scale(.99)" }, { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" }], { duration: 380, delay: Math.min(i, 6) * 22, easing: LIST_SPRING, fill: "backwards" }));
  }
  /* Below the trigger, or above it when there is more room there; never under a bar. */
  function gselPlace() {
    if (!gs) return;
    const { trigger, menu, list } = gs, r = trigger.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = innerHeight;
    let ceiling = 0, floor = vh;
    document.querySelectorAll(".hdr, .catnav, .stb, .dock, .pbar.show, .abar").forEach(b => {
      const cs = getComputedStyle(b), br = b.getBoundingClientRect();
      if (cs.display === "none" || cs.visibility === "hidden" || !["fixed", "sticky"].includes(cs.position) || !br.height || br.bottom <= 0 || br.top >= vh) return;
      if (br.top < vh / 2) ceiling = Math.max(ceiling, br.bottom); else floor = Math.min(floor, br.top);
    });
    const below = floor - r.bottom - 14, above = r.top - ceiling - 14;
    const width = Math.min(Math.max(r.width, gs.cfg.mw || 176), vw - 24);
    menu.style.width = width + "px";
    const desired = Math.min(320, list.scrollHeight + 8);
    const onTop = below < desired && above > below;
    const height = Math.min(desired, Math.max(0, Math.min(52, floor - ceiling - 16), onTop ? above : below));
    menu.dataset.side = onTop ? "top" : "bottom";
    menu.style.transformOrigin = `${onTop ? "bottom" : "top"} left`;
    menu.style.left = Math.max(12, Math.min(r.left, vw - width - 12)) + "px";
    const y = onTop ? r.top - height - 6 : r.bottom + 6;
    menu.style.top = Math.max(ceiling + 8, Math.min(y, floor - height - 8)) + "px";
    menu.style.maxHeight = height + "px";
  }
  /* The highlight glides to row i (220ms); the first placement does not slide. */
  function gselActive(i, first = false) {
    if (!gs) return; gs.active = i;
    const o = gs.list.querySelector(`[data-i="${i}"]`), pill = gs.list.querySelector(".gsel-pill");
    gs.list.toggleAttribute("data-live", !!o);
    if (o) gs.trigger.setAttribute("aria-activedescendant", o.id); else gs.trigger.removeAttribute("aria-activedescendant");
    if (!o) { pill.style.opacity = "0"; return; }
    pill.style.transitionDuration = first || pill.style.opacity !== "1" ? "0ms, 150ms" : "";
    pill.style.transform = `translateY(${o.offsetTop}px)`; pill.style.height = o.offsetHeight + "px"; pill.style.opacity = "1";
    pill.toggleAttribute("data-rest", i === gs.sel);
    const l = gs.list;
    if (o.offsetTop < l.scrollTop) l.scrollTop = o.offsetTop; else if (o.offsetTop + o.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = o.offsetTop + o.offsetHeight - l.clientHeight;
  }
  function gselClose(instant = false) {
    if (!gs) return; const g = gs; gs = null;
    g.trigger.setAttribute("aria-expanded", "false"); g.trigger.removeAttribute("aria-activedescendant"); g.trigger.removeAttribute("aria-controls");
    const done = () => { g.menu.remove(); if (!S.ov && !gs) lock(false); };
    if (instant || S.reduce) return done();
    // The page stays still through the closing frames too.
    g.menu.dataset.state = "closing"; g.menu.setAttribute("aria-hidden", "true");
    setTimeout(done, 140);
  }
  function gselPick(i) {
    if (!gs || gs.menu.dataset.state !== "open") return;
    const g = gs, o = g.cfg.opts[i]; if (!o) return;
    gselClose(); g.trigger.focus({ preventScroll: true });
    if (o.v !== g.cfg.value) { S.gsSwap = g.key; g.cfg.onPick(o.v); }
  }
  function gselKey(e) {
    const tr = e.target.closest?.(".gsel-t"); if (!tr) return false;
    const k = e.key, open = !!gs && gs.trigger === tr;
    if (k === "Escape" && open) { e.preventDefault(); e.stopPropagation(); gselClose(); return true; }
    if (k === "Tab") { if (open) gselClose(); return false; }
    if (!open && ["Enter", " ", "ArrowDown", "ArrowUp"].includes(k)) { e.preventDefault(); gsKeyOpen = true; gselOpen(tr, k === "ArrowUp"); return true; }
    if (!open) return false;
    const n = gs.cfg.opts.length;
    if (k === "Enter" || k === " ") { e.preventDefault(); gsKeyOpen = true; gselPick(gs.active < 0 ? gs.sel : gs.active); return true; }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(k)) { e.preventDefault(); gselActive(k === "Home" ? 0 : k === "End" ? n - 1 : Math.max(0, Math.min(n - 1, gs.active + (k === "ArrowDown" ? 1 : -1)))); return true; }
    if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) { const m = gs.cfg.opts.findIndex(o => o.text.toLowerCase().startsWith(k.toLowerCase())); if (m >= 0) { e.preventDefault(); gselActive(m); } return true; }
    return false;
  }
  document.addEventListener("keyup", () => { if (gsKeyOpen) setTimeout(() => { gsKeyOpen = false; }); });
  // A press anywhere else, or focus moving elsewhere, closes it.
  document.addEventListener("pointerdown", e => { if (gs && !gs.trigger.contains(e.target) && !gs.menu.contains(e.target)) gselClose(); }, true);
  document.addEventListener("focusin", e => { if (gs && !gs.trigger.contains(e.target) && !gs.menu.contains(e.target)) gselClose(); });
  addEventListener("resize", () => gselPlace());

  function toolsHTML(pi) {
    const d = dens(), c = devClass();
    // Products per page: Glide Select (never a plain browser dropdown). Phones show the number only.
    const per = gselHTML("per", PER.map(n => ({ v: String(n), text: t("nPerPage", { n }), short: c === "phone" ? String(n) : null })), String(pi.per), t("perPage"), v => setPer(+v));
    return `<div class="ptools" data-ptools>
      <p class="range" tabindex="-1" aria-live="polite">${rangeTxt(pi, "t")}</p>
      ${per}
      <div class="seg" role="group" aria-label="${t("perRow")}" data-glide="dens"><span class="glide" aria-hidden="true"></span>${rowChoices().map(n => `<button data-act="dens" data-n="${n}" aria-pressed="${n === d}" aria-label="${t("nPerRow", { n })}">${densIcon(n)}</button>`).join("")}</div>
      ${pi.pages > 1 ? `<div class="pmini" role="group" aria-label="${t("pages")}">${stepBtn(pi, -1)}<span class="pm-t" aria-label="${t("page", { n: pi.page })} / ${pi.pages}"><span class="pm-w" aria-hidden="true">${t("page", { n: "" }).trim()} </span><b data-roll="mpage" aria-hidden="true">${pi.page}</b><span aria-hidden="true"> / ${pi.pages}</span></span>${stepBtn(pi, 1)}</div>` : ""}
    </div>`;
  }
  function pagerHTML(pi) {
    if (pi.pages <= 1) return `<div data-pager></div>`;
    return `<nav class="pager" data-pager aria-label="${t("pages")}">
      ${stepBtn(pi, -1, "pg-step", true)}
      <div class="pg-nums" data-glide="pages"><span class="glide" aria-hidden="true"></span>${pageNums(pi.page, pi.pages).map(n => n === "…" ? `<span class="pg-gap" aria-hidden="true">…</span>` : `<button data-act="page" data-p="${n}" ${n === pi.page ? 'aria-current="page"' : ""} aria-label="${t("page", { n })}">${n}</button>`).join("")}</div>
      ${stepBtn(pi, 1, "pg-step", true)}
      <p class="pg-sum">${rangeTxt(pi, "b")}</p></nav>`;
  }
  function cardsHTML(list, pi) {
    const sh = S.shop, grouped = sh.sort === "best" && !sh.q, shown = list.slice(pi.from - 1, pi.to);
    return shown.map(f => card(f, { badge: !grouped })).join("");
  }
  const shopHash = () => { const q = new URLSearchParams(); const sh = S.shop; if (sh.cat) q.set("cat", sh.cat); if (sh.q) q.set("q", sh.q); if (sh.brands.length === 1) q.set("brand", sh.brands[0]); if (sh.page > 1) q.set("page", sh.page); const s = q.toString(); return `#/shop${s ? "?" + s : ""}`; };

  function shopScreen() {
    const sh = S.shop, list = shopList(), nFilters = sh.brands.length + (sh.sort !== "best" ? 1 : 0);
    const title = sh.q ? t("resultsFor", { q: esc(sh.q) }) : sh.cat ? catName(sh.cat) : t("allProducts");
    const pi = pageInfo(list.length), d = dens();
    const results = !list.length
      ? `<div class="empty"><span class="ic-big">${I("search")}</span><h2 class="h-sec">${t("emptyTitle", { q: esc(sh.q) })}</h2><p class="muted">${t("emptyBody")}</p><a class="btn btn-p" href="#/shop" data-act="clearq">${t("emptyCta")}</a></div>`
      : `${toolsHTML(pi)}<div class="grid d${d}" style="--cols:${d}" data-grid>${cardsHTML(list, pi)}</div>${pagerHTML(pi)}`;
    // Wide tablets: categories live in the header bar, so the sidebar only refines (sort, brand).
    const brandsHere = D.brands.filter(b => FAMS.some(f => f.brand === b.slug && inCat(f, sh.cat)));
    // Sort is a dropdown, so it is a Glide Select (as the site's shop bar); picking one shows the
    // loader in place of the chevron while the results change.
    const sortSel = gselHTML("sort", Object.entries(t("sorts")).map(([k, v]) => ({ v: k, text: v })), sh.sort, t("sortLabel"), v => setSort(v));
    const side = `<aside class="side"><h3>${t("sortLabel")}</h3>${sortSel}
      <h3>${t("brand")}</h3>${brandsHere.map(b => `<button data-act="sbrand" data-b="${b.slug}" aria-pressed="${sh.brands.includes(b.slug)}">${esc(b.name)}<span>${FAMS.filter(f => f.brand === b.slug && inCat(f, sh.cat)).length}</span></button>`).join("")}</aside>`;
    return `${header()}<main class="page enter" id="main">
      <div class="ptitle"><h1 class="h-page">${title}</h1><span class="muted">${t(list.length === 1 ? "countOne" : "countMany", { count: list.length })}</span>${sh.q ? `<button class="tlink wide-only" data-act="clearq">${t("clearSearch")}${I("close", "ic-s")}</button>` : ""}</div>
      ${sh.cat && !sh.q ? `<p class="blurb">${t("blurbs")[sh.cat] || ""}</p>` : ""}
      <div class="stb wide-hide">${sh.q ? `<button class="qchip" data-act="clearq">${esc(sh.q)}${I("close", "ic-s")}<span class="vh">${t("clearSearch")}</span></button>` : ""}
        <div class="cats" data-drag>${rsegHTML({ key: "cats", label: t("category"), act: "cat", value: sh.q ? "-" : sh.cat || "", items: [null, ...CAT_ORDER].map(c => ({ v: c || "", label: c ? catName(c) : t("allProducts"), attrs: ` data-c="${c || ""}"` })) })}</div>
        <button class="fbtn" data-act="open" data-ov="filter" aria-label="${t("filters")}">${I("sliders", "ic-s")}${t("filter")}${nFilters ? `<span class="badge">${nFilters}</span>` : ""}</button></div>
      <div class="shop-layout">${side}<div class="wrap results" data-results>${results}</div></div>
      ${footer()}</main>`;
  }

  /* Paging and density changes update only the results, so they can move instead of popping:
     the range numbers roll, the cards cross-slide in the direction of travel (page) or reflow
     from where they were (density, per page), and the selection pills glide. */
  const EASE = "cubic-bezier(.22,.75,.24,1)";
  function updateResults(kind, dir = 1, from = null) {
    const res = root.querySelector("[data-results]"), grid = res?.querySelector("[data-grid]");
    if (!grid) return render(true);
    const list = shopList(), pi = pageInfo(list.length), d = dens();
    // Before: numbers, pill positions, card positions, and where focus was.
    const rolls = new Map([...res.querySelectorAll("[data-roll]")].map(el => [el.dataset.roll, { v: el.textContent, w: el.getBoundingClientRect().width }]));
    const pills = new Map([...res.querySelectorAll("[data-glide]")].map(c => [c.dataset.glide, c.querySelector(".glide")?._at]));
    const rects = new Map([...grid.querySelectorAll("[data-card]")].map(el => [el.dataset.card, el.getBoundingClientRect()]));
    const focus = document.activeElement?.closest?.("[data-results] [data-act], [data-per]");
    const focusKey = focus && (focus.matches("[data-per]") ? "[data-per]" : focus.dataset.step ? `${focus.closest(".pager") ? ".pager" : ".pmini"} [data-step="${focus.dataset.step}"]` : `[data-act="${focus.dataset.act}"][data-n="${focus.dataset.n}"]`);
    let ghost = null;
    if (kind === "page" && !S.reduce) {
      const gr = grid.getBoundingClientRect(), hr = res.getBoundingClientRect();
      ghost = grid.cloneNode(true); ghost.removeAttribute("data-grid"); ghost.classList.add("ghost"); ghost.inert = true; ghost.setAttribute("aria-hidden", "true");
      Object.assign(ghost.style, { position: "absolute", left: gr.left - hr.left + "px", top: gr.top - hr.top + "px", width: gr.width + "px", margin: 0 });
    }
    // Write the new state.
    res.querySelector("[data-ptools]").outerHTML = toolsHTML(pi);
    grid.className = `grid d${d}`; grid.style.setProperty("--cols", d);
    if (kind !== "dens") grid.innerHTML = cardsHTML(list, pi);
    res.querySelector("[data-pager]").outerHTML = pagerHTML(pi);
    if (ghost) res.append(ghost);
    history.replaceState(null, "", shopHash());
    // Paging from below the fold: bring the top of the results into view (instantly, then animate).
    const tools = res.querySelector("[data-ptools]");
    if (kind === "page" && tools.getBoundingClientRect().top < stickyTop()) tools.scrollIntoView({ block: "start", behavior: "instant" });
    // After: animate.
    rollNumbers(res, rolls);
    placePills(res, pills);
    const cards = [...grid.children];
    if (S.reduce) grid.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 160, easing: "ease-out" });
    else if (kind === "page") {
      ghost.animate([{ transform: "none", opacity: 1 }, { transform: `translateX(${-dir * 48}px)`, opacity: 0 }], { duration: 300, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }).onfinish = () => ghost.remove();
      cards.forEach((c, i) => c.animate([{ transform: `translateX(${dir * 56}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, delay: 60 + Math.min(i, 8) * 30, easing: EASE, fill: "backwards" }));
    } else reflow(cards, rects);
    if (from === "bottom") res.querySelector(".range")?.focus({ preventScroll: true });
    else if (focusKey) (res.querySelector(`${focusKey}:not([disabled])`) || res.querySelector('.pager [aria-current="page"]'))?.focus({ preventScroll: true });
    tell();
  }
  /* Cards move from where they were to where they are (FLIP); new ones rise in. */
  function reflow(cards, rects) {
    const vh = innerHeight;
    cards.forEach((el, i) => {
      const b = rects.get(el.dataset.card), a = el.getBoundingClientRect();
      if (!el.dataset.card) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" }); return; }
      // A card that was not on the page before fades in (160ms), as on the site.
      if (!b) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out", fill: "backwards" }); return; }
      if ((a.bottom < 0 && b.bottom < 0) || (a.top > vh && b.top > vh)) return;
      const dx = b.left - a.left, dy = b.top - a.top, sx = b.width / a.width, sy = b.height / a.height;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < .01 && Math.abs(sy - 1) < .01) return;
      el.animate([{ transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 480, easing: EASE });
    });
  }
  /* A changed number rolls: the old one leaves upwards as the new one arrives from below (or the
     other way when the number goes down). Reduced motion: a quick fade. */
  function rollNumbers(scope, before) {
    scope.querySelectorAll("[data-roll]").forEach(el => {
      const old = before.get(el.dataset.roll), now = el.textContent;
      if (!old || old.v === now) return;
      if (S.reduce) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" }); return; }
      const up = +now > +old.v ? 1 : -1, w = el.getBoundingClientRect().width;
      el.classList.add("rolling");
      el.innerHTML = `<span>${now}</span><span class="r-old" aria-hidden="true">${old.v}</span>`;
      const [n, o] = el.children, opt = { duration: 460, easing: EASE };
      el.animate([{ minWidth: old.w + "px" }, { minWidth: w + "px" }], opt);
      o.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${-up * 100}%)`, opacity: 0 }], { ...opt, fill: "forwards" });
      n.animate([{ transform: `translateY(${up * 100}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], opt).onfinish = () => { el.textContent = now; el.classList.remove("rolling"); };
    });
  }
  /* The highlight pill under the chosen density and the current page glides to its new place. */
  function placePills(scope, before) {
    scope.querySelectorAll("[data-glide]").forEach(c => {
      const p = c.querySelector(".glide"), on = c.querySelector('[aria-pressed="true"], [aria-current="page"]');
      if (!p) return; if (!on) { p.hidden = true; return; }
      const at = { x: on.offsetLeft, w: on.offsetWidth }, b = before?.get(c.dataset.glide);
      p._at = at; p.hidden = false;
      Object.assign(p.style, { transform: `translateX(${at.x}px)`, width: at.w + "px" });
      if (b && !S.reduce && (b.x !== at.x || b.w !== at.w)) p.animate([{ transform: `translateX(${b.x}px)`, width: b.w + "px" }, { transform: `translateX(${at.x}px)`, width: at.w + "px" }], { duration: 380, easing: EASE });
    });
  }
  /* Height of the bars stuck to the top of the screen, so scrolled-to content sits below them. */
  const stickyTop = () => [...document.querySelectorAll(".hdr, .catnav, .stb")].reduce((m, el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return cs.display !== "none" && cs.position === "sticky" && r.bottom > 0 ? Math.max(m, r.bottom) : m; }, 0) + 8;
  function goPage(p, el) {
    const pi = pageInfo(shopList().length); p = Math.max(1, Math.min(pi.pages, p));
    if (p === pi.page) return;
    const dir = p > pi.page ? 1 : -1; S.shop.page = p;
    updateResults("page", dir, el?.closest(".pager") ? "bottom" : "top");
  }
  /* Filtered results (category, sort, brand, search, the filter sheet): only the results change,
     with a 160ms fade (brain/ANIMATIONS.md, shop paging). The category controls stay in place, so
     their thumb can travel; the title, blurb, sidebar and bar badges are swapped in. */
  function shopSoft() {
    gselClose(true);
    const main = root.querySelector("main"), tmp = document.createElement("div");
    tmp.innerHTML = shopScreen();
    const next = tmp.querySelector("main");
    if (!main || !next || !main.querySelector("[data-results]")) return render(true);
    const focusSort = document.activeElement?.matches?.("[data-sort]");
    main.querySelector(".ptitle").replaceWith(next.querySelector(".ptitle"));
    main.querySelector(".blurb")?.remove();
    const nb = next.querySelector(".blurb"); if (nb) main.querySelector(".ptitle").after(nb);
    const stb = main.querySelector(".stb"), nstb = next.querySelector(".stb");
    stb.querySelector(".qchip")?.remove();
    const nq = nstb.querySelector(".qchip"); if (nq) stb.prepend(nq);
    stb.querySelector(".fbtn").replaceWith(nstb.querySelector(".fbtn"));
    main.querySelector(".side").replaceWith(next.querySelector(".side"));
    main.querySelector("[data-results]").replaceWith(next.querySelector("[data-results]"));
    const at = S.shop.q ? -1 : [null, ...CAT_ORDER].indexOf(S.shop.cat || null);
    document.querySelectorAll('[data-rs="cats"], [data-rs="catnav"]').forEach(s => { if (+s.dataset.at !== at) { if (at < 0) { s.dataset.at = -1; rsMeasure(s); s.querySelectorAll(":scope > .rs-i").forEach(i => { i.setAttribute("aria-checked", "false"); i.removeAttribute("aria-current"); }); } else rsTravel(s, at); } });
    const res = main.querySelector("[data-results]");
    res.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" });
    const tools = res.querySelector("[data-ptools]") || res;
    if (tools.getBoundingClientRect().top < stickyTop()) scrollBy({ top: tools.getBoundingClientRect().top - stickyTop(), behavior: "instant" });
    placePills(res);
    if (focusSort) document.querySelector("[data-sort]")?.focus({ preventScroll: true });
    tell();
  }
  /* A category: the thumb travels at once; the loader shows in it while the results load. */
  function catPick(el) {
    const c = el.dataset.c || null, seg = el.closest("[data-rs]"), i = +el.dataset.rsI, to = `#/shop${c ? `?cat=${c}` : ""}`;
    if (S.route.name !== "shop" || !seg) return go(to);
    if ((S.shop.cat || null) === c && !S.shop.q) return;
    document.querySelectorAll('[data-rs="cats"], [data-rs="catnav"]').forEach(s => rsTravel(s, i));
    rsPending(seg, i, S.reduce ? 200 : 380, () => go(to));
  }
  function setSort(v) {
    S.shop.sort = v; S.shop.page = 1;
    const tr = document.querySelector("[data-sort]");
    tr?.setAttribute("aria-busy", "true");
    tr?.querySelector(".gsel-c")?.replaceWith(Object.assign(document.createElement("span"), { className: "gsel-b", innerHTML: latt() }));
    setTimeout(shopSoft, S.reduce ? 200 : 380);
  }

  function setPer(n) {
    if (!PER.includes(n) || n === S.view.per) return;
    const first = (S.shop.page - 1) * S.view.per + 1; // keep the first product on screen in view
    S.view.per = n; S.shop.page = Math.ceil(first / n); persist();
    updateResults("per");
  }
  function setDens(n) {
    const c = devClass(); if (!DENS[c].includes(n) || n === dens()) return;
    S.view.dens[c] = n; persist(); updateResults("dens");
  }

  /* ---------- Product page ---------- */
  function productScreen() {
    const f = byId.get(S.route.id) || byId.get("ep01-a");
    if (S.route.q.s && f.sizes.some(s => s.sku === S.route.q.s) && !S.ovData.keepSel) S.sel[f.id] = S.route.q.s;
    const sku = selSku(f), s = bySku.get(sku).s, q = qtyOf(sku), [nc, nt] = noteFor(s);
    const idx = f.sizes.findIndex(z => z.sku === sku);
    const related = FAMS.filter(x => x.id !== f.id && inCat(x, f.category)).slice(0, 8);
    const pq = S.pdpQty || 1;
    return `${header()}<main class="page enter" id="main">
      <a class="back" href="#/shop?cat=${f.category}">${I("chevronLeft", "ic-s")}${catName(f.category)}</a>
      <div class="pdp">
        <div class="gal" aria-roledescription="carousel" aria-label="${esc(full(f))}">
          <div class="gal-track" data-gal="${f.id}" data-drag>${f.sizes.map((z, i) => `<div class="gal-slide" role="group" aria-label="${t("photoOf", { n: i + 1, total: f.sizes.length })} · ${z.size}"><img src="${z.image}" alt="${esc(full(f))}, ${z.size}"></div>`).join("")}</div>
          <button class="ibtn ibtn-soft zbtn" data-act="open" data-ov="zoom" aria-label="${t("zoomPhoto")}">${I("zoom")}</button>
          ${f.sizes.length > 1 ? `<div class="dots" data-dotsfor="gal">${f.sizes.map((z, i) => `<i class="${i === idx ? "on" : ""}"></i>`).join("")}</div>` : ""}
          <div class="thumbs">${f.sizes.map(z => `<button data-act="size" data-f="${f.id}" data-sku="${z.sku}" aria-current="${z.sku === sku}" aria-label="${z.size}"><img src="${z.image}" alt=""></button>`).join("")}</div>
        </div>
        <div>
          <section class="pinfo">
            <p class="brandln">${esc(f.brandName)} <span>· ${catName(f.category)}</span>${f.bestSeller ? ` <span class="tag tag-best">${t("bestSeller")}</span>` : ""}</p>
            <h1 class="h-page">${esc(f.name)}</h1>
            <div class="pprice" data-pprice>${P(s.price, "price-l")}<span class="note ${nc || "ok"}">${nt || t("inStock")}</span></div>
            ${f.sizes.length > 1 ? `<div class="psizes"><span class="k">${t("chooseSize")}</span><div class="sizes" role="group" aria-label="${t("chooseSize")}">${f.sizes.map(z => `<button class="chip ${z.inStock ? "" : "out"}" data-act="size" data-f="${f.id}" data-sku="${z.sku}" aria-pressed="${z.sku === sku}"><span>${z.size}</span></button>`).join("")}</div></div>` : `<p class="t14 muted" style="margin-top:8px">${t("packSize")}: ${s.size}</p>`}
            ${pdpAddHTML(f, s)}
          </section>
          <section class="promises">
            <div class="lrow"><span class="ic-c">${I("wallet", "ic-s")}</span><div class="tx"><b>${t("promisePay")}</b></div></div>
            <div class="lrow"><span class="ic-c">${I("truck", "ic-s")}</span><div class="tx"><b>${t("promiseDelivery")}</b><span>${t("feeNote")}</span></div></div>
            <div class="lrow"><span class="ic-c">${I("shield", "ic-s")}</span><div class="tx"><b>${t("promiseGenuine")}</b></div></div>
          </section>
          <section class="acc">
            ${acc("desc", t("description"), `<p class="muted">${t("noDescription")}</p>`)}
            ${acc("det", t("details"), detHTML(f, s))}
            ${acc("ret", t("returnsTitle"), t("returns").map(x => `<p style="margin-bottom:8px">${x}</p>`).join(""))}
          </section>
        </div>
      </div>
      ${related.length ? `<section class="sec"><div class="wrap sec-h"><h2 class="h-sec">${t("goesWith")}</h2><a class="tlink" href="#/shop?cat=${f.category}">${t("viewAll")}${I("arrowRight", "ic-s")}</a></div>${rail(related, { label: t("goesWith") })}</section>` : ""}
      ${footer()}</main>
      ${pbarHTML(f, s)}`;
  }

  /* ---------- Product page add to cart (brain/ANIMATIONS.md) ----------
     = AddToCartButton (src/components/product/AddToCartControl.tsx): ONE persistent row. Before
     adding, a quantity stepper (10rem on phones and tablets) and Add To Cart share the width; once
     in the cart the stepper widens to show the cart quantity (the bin at 1) and the button narrows
     to View Cart (8rem). Both widths glide together, 380ms cubic-bezier(.32,.72,0,1); labels and
     icons cross-fade in fixed boxes (200ms), so nothing below moves. Patched in place (pdpSync). */
  function pdpAddHTML(f, s) {
    if (!s.inStock) return `<div class="addrow" data-addrow><button class="btn btn-block pa-out" disabled>${t("outOfStock")}</button></div>`;
    return `<div class="addrow pdp-add" data-addrow data-sku="${s.sku}">
      <div class="pa-stp"><button class="pa-dec" data-act="padec"><span class="pa-ic pa-minus">${I("minus", "ic-s")}</span><span class="pa-ic pa-bin">${I("trash", "ic-s")}</span></button><span class="pa-n"><span class="pa-req"></span><span class="pa-cart"></span></span><button class="pa-inc" data-act="painc">${I("plus", "ic-s")}</button></div>
      <button class="btn btn-p pa-btn" data-act="paadd"><span class="pa-l pa-add">${I("cart", "ic-s")}${t("addToCart")}</span><span class="pa-l pa-view">${t("viewCart")}</span></button></div>`;
  }
  /* The phone's bottom bar (PdpAddBar): price or cart total, and a 48px pill that glides between
     Add To Cart (9.5rem) and View Cart · N items (12rem; under 390px it keeps 9.5rem). */
  function pbarHTML(f, s) {
    return `<div class="pbar" data-pbar data-sku="${s.sku}" aria-hidden="true"><div class="tx"><b class="pb-1"></b><span class="pb-2"></span></div>
      <button class="btn btn-p pa-btn pb-btn" data-act="paadd" tabindex="-1" ${s.inStock ? "" : "disabled"}>${s.inStock ? `<span class="pa-l pa-add">${t("addToCart")}</span><span class="pa-l pa-view"><span class="pb-long"></span><span class="pb-short">${t("viewCart")}</span></span>` : `<span class="pa-l">${t("outOfStock")}</span>`}</button></div>`;
  }
  /* ---------- Changing size on the product page (brain/ANIMATIONS.md) ----------
     = variant-switch.ts, ProductHeroPhoto.tsx and VariantScroll (ProductVariants.tsx): nothing is
     redrawn and nothing snaps to the top. The new photo fades in over the old one (300ms ease-out);
     if it takes more than 150ms the Lattice loader shows in the centre. The price, stock note, size
     choice and details change in place. If the top of the product has scrolled away, the page
     glides back up to it (380-700ms, an ease-in-out curve) and any wheel, touch or key stops the
     glide. Reduced motion: an instant change and an instant scroll. */
  function pdpSize(f, how) {
    const sku = selSku(f), s = bySku.get(sku).s, main = root.querySelector("main"); if (!main) return;
    history.replaceState(null, "", `#/p/${f.id}?s=${sku}`); S.route = parse(); S.pdpQty = 1;
    const i = f.sizes.findIndex(z => z.sku === sku), gal = main.querySelector("[data-gal]");
    if (gal && how !== "swipe") pdpPhoto(gal, i);
    main.querySelectorAll(".psizes .chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.sku === sku));
    main.querySelectorAll(".thumbs button").forEach(b => b.setAttribute("aria-current", b.dataset.sku === sku));
    main.querySelectorAll("[data-dotsfor=gal] i").forEach((d, j) => d.classList.toggle("on", j === i));
    const pp = main.querySelector("[data-pprice]");
    pp.innerHTML = `${P(s.price, "price-l")}<span class="note"></span>`; pp.querySelector(".price").classList.add("swap");
    const det = main.querySelector('#ab-det .ab-in'); if (det) det.innerHTML = detHTML(f, s);
    // A different item: its own row and bar, at rest (as the site's next page mounts them).
    const row = main.querySelector("[data-addrow]"), nr = document.createElement("div"); nr.innerHTML = pdpAddHTML(f, s);
    row.className = nr.firstElementChild.className; row.innerHTML = nr.firstElementChild.innerHTML;
    if (nr.firstElementChild.dataset.sku) row.dataset.sku = sku; else delete row.dataset.sku;
    const bar = root.querySelector("[data-pbar]");
    if (bar) { const shown = bar.classList.contains("show"), nb = document.createElement("div"); nb.innerHTML = pbarHTML(f, s); bar.innerHTML = nb.firstElementChild.innerHTML; bar.dataset.sku = sku; bar.querySelector("button").tabIndex = shown ? 0 : -1; }
    [row, bar].forEach(x => x?.classList.add("pa-still"));
    pdpSync();
    requestAnimationFrame(() => requestAnimationFrame(() => [row, bar].forEach(x => x?.classList.remove("pa-still"))));
    if (how !== "swipe") pdpGlide(main.querySelector(".pdp"));
    tell();
  }
  function pdpPhoto(gal, i) {
    const box = gal.parentElement, k = Math.round(gal.scrollLeft / gal.clientWidth), slide = gal.children[i];
    box.querySelectorAll(".gal-ghost, .gal-load").forEach(n => n.remove());
    if (!slide || k === i) return;
    if (S.reduce) { gal.scrollLeft = gal.clientWidth * i; return; }
    // The new photo is laid over the old one at opacity 0 and fades in once it has loaded; then the
    // swipe row moves under it and the copy goes. The frame is never empty.
    const ghost = slide.cloneNode(true);
    ghost.className = "gal-slide gal-ghost"; ghost.setAttribute("aria-hidden", "true"); ghost.removeAttribute("role"); ghost.style.opacity = 0;
    box.append(ghost);
    const img = ghost.querySelector("img");
    let loader = null;
    const slow = setTimeout(() => { loader = Object.assign(document.createElement("span"), { className: "gal-load", innerHTML: latt("l") }); loader.style.height = gal.clientHeight + "px"; box.append(loader); }, 150);
    const show = () => {
      clearTimeout(slow); loader?.remove();
      ghost.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out", fill: "forwards" }).onfinish = () => { gal.scrollLeft = gal.clientWidth * i; setTimeout(() => ghost.remove(), 60); };
    };
    if (img.complete && img.naturalWidth) show(); else img.onload = img.onerror = show;
  }
  function pdpGlide(area) {
    if (!area) return;
    const head = document.querySelector(".hdr"), offset = (head && document.documentElement.dataset.head !== "hidden" ? head.offsetHeight : 0) + 12;
    const target = Math.max(0, area.getBoundingClientRect().top + scrollY - offset);
    if (scrollY <= target + 4) return;
    if (S.reduce) return scrollTo({ top: target, behavior: "instant" });
    const from = scrollY, d = target - from, ms = Math.min(700, Math.max(380, Math.abs(d) * .45)), t0 = performance.now();
    let live = true;
    const stop = () => { live = false; };
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(ty => addEventListener(ty, stop, { passive: true, once: true }));
    const step = now => { if (!live) return; const p = Math.min(1, (now - t0) / ms), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; scrollTo(0, from + d * e); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const detHTML = (f, s) => `<dl class="dl"><dt>${t("brand")}</dt><dd>${esc(f.brandName)}</dd><dt>${t("packSize")}</dt><dd>${s.size}</dd><dt>${t("category")}</dt><dd>${catName(f.category)}</dd><dt>${t("packType")}</dt><dd>${esc((s.pack || "").replace(/^./, c => c.toUpperCase()))}</dd></dl>`;

  /* Bring the row and bar to the current state (and the price note). Called after every change. */
  function pdpSync() {
    const row = root.querySelector(".pdp-add"), bar = root.querySelector("[data-pbar]");
    const sku = (row || bar)?.dataset.sku; if (!sku) return;
    const { f, s } = bySku.get(sku), q = qtyOf(sku), inCart = q > 0, pq = Math.min(S.pdpQty || 1, Math.max(1, Math.min(s.available, 20))), name = `${full(f)} ${s.size}`;
    if (row) {
      row.dataset.inCart = inCart; row.dataset.bin = inCart && q === 1;
      const dec = row.querySelector(".pa-dec"), inc = row.querySelector(".pa-inc");
      row.querySelector(".pa-req").textContent = pq; row.querySelector(".pa-cart").textContent = q || "";
      dec.setAttribute("aria-label", inCart ? qsLabel(q, name) : t("decrease"));
      dec.disabled = !inCart && pq <= 1;
      inc.setAttribute("aria-label", inCart ? `${t("increase")} · ${name}` : t("increase"));
      inc.disabled = inCart ? q >= s.available : pq >= Math.min(s.available, 20);
      row.querySelector(".pa-add").setAttribute("aria-hidden", inCart); row.querySelector(".pa-view").setAttribute("aria-hidden", !inCart);
    }
    if (bar) {
      bar.dataset.inCart = inCart;
      const n = cartCount(), items = t(n === 1 ? "itemsOne" : "itemsMany", { count: n });
      bar.querySelector(".pb-1").innerHTML = inCart ? P(cartTotal()) : P(s.price * (s.inStock ? pq : 1));
      bar.querySelector(".pb-2").textContent = inCart ? items : pq > 1 && s.inStock ? `${s.size} × ${pq}` : s.size;
      const long = bar.querySelector(".pb-long"); if (long) long.textContent = t("viewCartWithCount", { items });
    }
    const pp = root.querySelector("[data-pprice] .note"), [nc, nt] = noteFor(s);
    if (pp) { pp.className = `note ${nc || "ok"}`; pp.textContent = nt || t("inStock"); }
  }
  /* Folds (ProductAccordion.tsx): the body opens by height (grid rows 0fr → 1fr) and opacity in
     300ms ease-out and the chevron turns; a closed body is inert. Never a pop that jumps the page. */
  const acc = (k, title, body) => { const open = !!S.open[k]; return `<button data-act="acc" data-k="${k}" aria-expanded="${open}" aria-controls="ab-${k}">${title}${I("chevronDown", "ic-s")}</button><div class="ab" id="ab-${k}" role="region" data-open="${open}"${open ? "" : " inert"}><div class="ab-in">${body}</div></div>`; };

  /* ---------- Cart ---------- */
  function line(l) {
    const { f, s } = bySku.get(l.sku);
    return `<div class="line" data-line="${l.sku}"><img src="${s.image}" alt=""><div class="tx"><b>${esc(full(f))}</b><span>${s.size} · ${P(s.price)} ${t("each")}</span></div>
      <div class="ctl"><div class="qty sm">${l.qty === 1 ? `<button data-act="qty" data-sku="${l.sku}" data-d="-1" aria-label="${esc(t("remove", { name: full(f) }))}">${I("trash", "ic-s")}</button>` : `<button data-act="qty" data-sku="${l.sku}" data-d="-1" aria-label="${t("decrease")}">${I("minus", "ic-s")}</button>`}<output>${l.qty}</output><button data-act="qty" data-sku="${l.sku}" data-d="1" aria-label="${t("increase")}" ${l.qty >= s.available ? "disabled" : ""}>${I("plus", "ic-s")}</button></div>${P(l.qty * s.price)}</div>
      ${l.qty >= s.available ? `<span class="note low" style="grid-column:2">${t("onlyLeft", { count: s.available })}</span>` : ""}</div>`;
  }
  const emptyCart = () => `<div class="empty"><span class="ic-big">${I("bag")}</span><h2 class="h-sec">${t("emptyCartTitle")}</h2><p class="muted">${t("emptyCartBody")}</p><a class="btn btn-p" href="#/shop" data-act="close">${t("startShopping")}</a></div>`;
  function cartScreen() {
    const n = cartCount();
    const also = FAMS.filter(f => !S.cart.some(l => bySku.get(l.sku).f.id === f.id) && f.bestSeller).slice(0, 8);
    return `${header()}<main class="page enter" id="main"><div class="ptitle"><h1 class="h-page">${t("yourCart")}</h1><span class="muted">${t(n === 1 ? "itemsOne" : "itemsMany", { count: n })}</span></div>
      <div class="wrap">${n ? `<div class="cart-layout"><div><div class="panel flat">${S.cart.map(line).join("")}</div><a class="tlink" href="#/shop">${I("arrowLeft", "ic-s")}${t("continueShopping")}</a></div>
        <aside class="panel" style="padding:16px"><h2 class="h-sec" style="margin-bottom:12px">${t("orderSummary")}</h2><div class="sum"><div><span>${t("subtotal")}</span>${P(cartTotal())}</div><div><span>${t("deliveryRow")}</span><span class="muted t14">${t("calculated")}</span></div><div class="tot"><span>${t("totalSoFar")}</span>${P(cartTotal())}</div></div>
        <a class="btn btn-p btn-block wide-only" href="#/checkout/1" style="margin-top:16px">${t("checkout")}${I("arrowRight", "ic-s")}</a></aside></div>` : emptyCart()}</div>
      ${n && also.length ? `<section class="sec"><div class="wrap sec-h"><h2 class="h-sec">${t("alsoNeed")}</h2></div>${rail(also, { label: t("alsoNeed") })}</section>` : ""}${footer()}</main>
      ${n ? `<div class="abar"><div class="tx"><span>${t("subtotal")}</span>${P(cartTotal(), "price-m")}</div><a class="btn btn-p" href="#/checkout/1">${t("checkout")}${I("arrowRight", "ic-s")}</a></div>` : ""}`;
  }

  /* ---------- Checkout ---------- */
  const zoneOf = () => zones.find(z => z.slug === S.co.zone);
  function coScreen() {
    const c = S.co, step = c.step, z = zoneOf();
    const prog = `<ol class="prog" aria-label="Checkout progress">${[t("yourDetails"), t("deliveryStep"), t("payment")].map((x, i) => `<li class="${i + 1 === step ? "on" : i + 1 < step ? "done" : ""}" ${i + 1 === step ? 'aria-current="step"' : ""}>${i + 1} ${x}</li>`).join("")}</ol>`;
    const done = [];
    if (step > 1) done.push(`<div class="done-step"><span class="ic-c">${I("check", "ic-s")}</span><div class="tx"><b>${t("yourDetails")}</b><span>${esc(c.name)} · ${esc(c.phone)}</span></div><button class="tlink" data-act="costep" data-n="1">${t("edit")}</button></div>`);
    if (step > 2) done.push(`<div class="done-step"><span class="ic-c">${I("check", "ic-s")}</span><div class="tx"><b>${t("deliveryStep")}</b><span>${esc(z?.name.replace(" (local)", "") || "")}${c.directions ? " · " + esc(c.directions) : ""}</span></div><button class="tlink" data-act="costep" data-n="2">${t("edit")}</button></div>`);
    const fld = (k, label, type, ph, opt = {}) => `<div class="fld ${c.err[k] ? "err" : ""}"><label for="f-${k}">${label}<em>${opt.optional ? t("optional") : t("required")}</em></label>
      ${type === "textarea" ? `<textarea class="inp" id="f-${k}" data-co="${k}" placeholder="${esc(ph)}">${esc(c[k])}</textarea>` : `<input class="inp" id="f-${k}" data-co="${k}" type="${type}" inputmode="${opt.mode || "text"}" autocomplete="${opt.ac || "off"}" placeholder="${esc(ph)}" value="${esc(c[k])}">`}
      ${c.err[k] ? `<span class="msg" role="alert">${I("alert", "ic-s")}${c.err[k]}</span>` : opt.help ? `<span class="help">${opt.help}</span>` : ""}</div>`;
    let body = "";
    if (step === 1) body = `<section class="form"><h2 class="h-sec">${t("yourDetails")}</h2>${fld("name", t("fullName"), "text", t("fullNamePh"), { ac: "name" })}${fld("phone", t("phone"), "tel", t("phonePh"), { mode: "tel", ac: "tel", help: t("phoneHelp") })}${fld("email", t("email"), "email", t("emailPh"), { optional: true, mode: "email", ac: "email" })}
      <button class="check" data-act="remember" aria-checked="${c.remember}" role="checkbox"><i>${c.remember ? I("check", "ic-s") : ""}</i><span><b class="w6">${t("remember")}</b><span class="t14 muted" style="display:block">${t("rememberHint")}</span></span></button></section>`;
    if (step === 2) body = `<section class="form"><h2 class="h-sec">${t("deliveryStep")}</h2>
      <div class="fld ${c.err.zone ? "err" : ""}"><span class="lb">${t("zone")}<em>${t("required")}</em></span><div role="radiogroup" aria-label="${t("zone")}">${zones.map(o => `<button class="opt" role="radio" data-act="zone" data-z="${o.slug}" aria-checked="${c.zone === o.slug}"><span class="radio-dot"></span><span class="tx"><b>${esc(o.name.replace(" (local)", ""))}</b></span>${P(o.fee)}</button>`).join("")}</div>
      <span class="help"><span class="tag tag-sample">${t("sampleData")}</span></span>${c.err.zone ? `<span class="msg" role="alert">${I("alert", "ic-s")}${t("zoneChoose")}</span>` : ""}</div>
      ${fld("directions", t("directions"), "text", t("directionsPh"), { ac: "street-address" })}${fld("notes", t("notes"), "textarea", t("notesPh"), { optional: true })}
      <div class="fld"><span class="lb">${t("preferredTime")}<em>${t("optional")}</em></span><div class="rs-strip">${rsegHTML({ key: "time", label: t("preferredTime"), act: "time", value: c.time, items: [["any", t("noPreference")], ["morning", t("morning")], ["afternoon", t("afternoon")], ["evening", t("evening")]].map(([k, v]) => ({ v: k, label: v, attrs: ` data-t="${k}"` })) })}</div></div></section>`;
    // Either/or: Rubber Segment (brain/ANIMATIONS.md); the chosen way's note sits below and changes with a 160ms fade.
    const PAYS = [["cash", t("cash"), t("cashNote"), "wallet"], ["digital", t("digital"), t("digitalNote"), "phone"]];
    if (step === 3) body = `<section class="form"><h2 class="h-sec">${t("payHow")}</h2>${rsegHTML({ key: "pay", label: t("payHow"), act: "pay", cls: "rs-eq", value: c.pay, items: PAYS.map(([k, a]) => ({ v: k, label: a, attrs: ` data-p="${k}"` })) })}<p class="pay-note" data-pay-note>${(PAYS.find(p => p[0] === c.pay) || PAYS[0])[2]}</p>
      <h2 class="h-sec" style="margin:20px 0 4px">${t("orderSummary")}</h2>${S.cart.map(l => { const { f, s } = bySku.get(l.sku); return `<div class="lrow" style="min-height:56px"><span class="tx"><b class="t14">${esc(full(f))}</b><span>${s.size} × ${l.qty}</span></span>${P(s.price * l.qty)}</div>`; }).join("")}
      <div class="sum" style="margin-top:12px"><div><span>${t("subtotal")}</span>${P(cartTotal())}</div><div><span>${t("deliveryRow")}</span>${P(z?.fee || 0)}</div><div class="tot"><span>${t("total")}</span>${P(cartTotal() + (z?.fee || 0))}</div></div></section>`;
    const fee = z ? z.fee : null;
    const action = step === 1 ? t("toDelivery") : step === 2 ? t("toPayment") : t("placeOrder", { total: `${CUR} ${fmt(cartTotal() + (fee || 0))}` });
    const aside = `<aside class="co-aside panel" style="padding:16px"><h2 class="h-sec" style="margin-bottom:8px">${t("orderSummary")}</h2>${S.cart.map(l => { const { f, s } = bySku.get(l.sku); return `<div class="lrow" style="min-height:56px"><img src="${s.image}" alt="" style="width:40px;height:48px;object-fit:contain"><span class="tx"><b class="t14">${esc(full(f))}</b><span>${s.size} × ${l.qty}</span></span>${P(s.price * l.qty)}</div>`; }).join("")}
      <div class="sum" style="margin-top:12px"><div><span>${t("subtotal")}</span>${P(cartTotal())}</div><div><span>${t("deliveryRow")}</span>${fee == null ? `<span class="muted t14">${t("calculated")}</span>` : P(fee)}</div><div class="tot"><span>${t("total")}</span>${P(cartTotal() + (fee || 0))}</div></div>
      <button class="btn btn-p btn-block" data-act="conext" style="margin-top:16px">${action}</button></aside>`;
    return `${header({ slim: true })}${prog}<main class="page enter" id="main"><div class="co-layout"><div>${done.join("")}${body}</div>${aside}</div></main>
      <div class="abar"><div class="tx"><span>${fee == null ? t("subtotal") : t("total")}</span>${P(cartTotal() + (fee || 0))}${fee == null ? `<span class="plus">${t("plusDelivery")}</span>` : ""}</div><button class="btn btn-p" data-act="conext">${step === 3 ? t("placeOrder", { total: "" }).replace(/[—\s]+$/, "") : action}</button></div>`;
  }

  /* ---------- Order received, track, contact ---------- */
  function orderScreen() {
    const o = S.order || { name: SAMPLE.name, phone: SAMPLE.phone, lines: S.cart.length ? S.cart : [{ sku: "EP01-A02", qty: 1 }], zone: zones[0], pay: "cash", directions: SAMPLE.directions, sample: true };
    const sub = o.lines.reduce((a, l) => a + l.qty * bySku.get(l.sku).s.price, 0), fee = o.zone?.fee || 0;
    return `${header()}<main class="page enter" id="main"><div class="wrap" style="max-width:640px;padding-top:24px">
      <div style="display:grid;justify-items:center;gap:10px;text-align:center"><span class="okmark">${I("check")}</span><h1 class="h-page">${t("received")}</h1><p class="t16">${t("thanks", { name: esc(o.name), phone: `<b class="w6">${esc(o.phone)}</b>` })}</p></div>
      <div class="ordno" style="margin-top:20px"><div><span class="t14 muted">${t("orderNumber")}</span><div class="price">${SAMPLE.order}</div><span class="tag tag-sample" style="margin-top:4px">${t("sample")}</span></div><button class="btn btn-s" data-act="copy" style="min-height:44px">${I("copy", "ic-s")}<span data-copy>${t("copy")}</span></button></div>
      <p class="t14 muted" style="margin-top:8px">${t("keepSafe")}</p>
      <div class="panel" style="margin-top:16px;padding:12px 16px"><h2 class="h-sec" style="margin-bottom:4px">${t("items")}</h2>${o.lines.map(l => { const { f, s } = bySku.get(l.sku); return `<div class="lrow" style="min-height:56px"><span class="tx"><b class="t14">${esc(full(f))}</b><span>${s.size} × ${l.qty}</span></span>${P(s.price * l.qty)}</div>`; }).join("")}
        <div class="sum" style="margin-top:8px"><div><span>${t("subtotal")}</span>${P(sub)}</div><div><span>${t("deliveryRow")}</span>${P(fee)}</div><div class="tot"><span>${t("total")}</span>${P(sub + fee)}</div></div></div>
      <div class="panel" style="margin-top:12px;padding:4px 16px"><div class="lrow"><span class="ic-c">${I("mapPin", "ic-s")}</span><div class="tx"><b>${t("deliveringTo")}</b><span>${esc(o.zone?.name.replace(" (local)", "") || "")} · ${esc(o.directions)}</span></div></div><div class="lrow"><span class="ic-c">${I("wallet", "ic-s")}</span><div class="tx"><b>${t("payingBy")}</b><span>${o.pay === "cash" ? t("cash") : t("digital")}</span></div></div></div>
      <div style="display:grid;gap:4px;margin-top:20px"><a class="btn btn-p btn-block" href="#/track?no=${SAMPLE.order}">${t("trackThis")}</a><a class="tlink" style="justify-content:center" href="#/shop">${t("keepShopping")}</a><a class="tlink" style="justify-content:center" href="#/contact?open=returns">${t("returnsTitle")}</a></div>
      </div>${footer()}</main>`;
  }
  function trackScreen() {
    const tr = S.track;
    const result = tr.shown ? `<div class="panel" style="margin-top:20px;padding:16px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2 class="h-sec">${SAMPLE.order}</h2><span class="tag tag-sample">${t("sample")}</span></div>
      <p class="t14 muted" style="margin:4px 0 16px">${t("status")}: <b class="w6" style="color:var(--blue)">${t("stages")[1][0]}</b></p>
      <ol class="tl">${t("stages").map(([a, b], i) => `<li class="${i < 1 ? "done" : i === 1 ? "now" : ""}"><span class="dot">${i < 1 ? I("check", "ic-s") : ""}</span><div><b>${a}</b><span>${b}</span></div></li>`).join("")}</ol>
      <button class="tlink" data-act="trackagain">${t("another")}</button></div>` : "";
    return `${header()}<main class="page enter" id="main"><div class="wrap" style="max-width:640px">
      <div class="ptitle" style="padding-inline:0"><h1 class="h-page">${t("trackTitle")}</h1></div><p class="t16 muted">${t("trackSub")}</p>
      ${tr.shown ? result : `<section class="panel" style="margin-top:16px;padding:16px">
        <div class="fld"><label for="t-no">${t("orderNo")}</label><input class="inp" id="t-no" data-tr="no" placeholder="JU-10428" value="${esc(tr.no)}"><span class="help">${t("orderNoHelp")}</span></div>
        <div class="fld"><label for="t-ph">${t("phone")}</label><input class="inp" id="t-ph" data-tr="phone" type="tel" inputmode="tel" placeholder="${t("phonePh")}" value="${esc(tr.phone)}"><span class="help">${t("sameNumber")}</span></div>
        <button class="btn btn-p btn-block" data-act="track">${t("trackSubmit")}</button></section>`}
      <section class="acc" style="margin-top:16px;border-radius:16px">${acc("stages", t("stagesTitle"), `<ol class="tl">${t("stages").map(([a, b]) => `<li><span class="dot"></span><div><b>${a}</b><span>${b}</span></div></li>`).join("")}</ol>`)}</section>
      <a class="tlink" href="#/contact">${I("message", "ic-s")}${t("needHelp")}</a></div>${footer()}</main>`;
  }
  function contactScreen() {
    const sample = `<span class="tag tag-sample">${t("sample")}</span>`;
    return `${header()}<main class="page enter" id="main"><div class="wrap" style="max-width:720px">
      <div class="ptitle" style="padding-inline:0"><h1 class="h-page">${t("talk")}</h1></div><p class="t16 muted">${t("talkSub")}</p>
      <div class="box" style="margin-top:16px">
        <a class="lrow" href="#/contact"><span class="ic-c" style="background:#e3f6ea;color:#1a7f3c">${I("whatsapp", "ic-s")}</span><div class="tx"><b>${t("whatsapp")} ${sample}</b><span>${t("whatsappBody")}</span></div>${I("chevronRight", "ic-s")}</a>
        <a class="lrow" href="#/contact"><span class="ic-c">${I("phone", "ic-s")}</span><div class="tx"><b>${t("callUs")} ${sample}</b><span>${t("callBody")}</span></div>${I("chevronRight", "ic-s")}</a>
        <a class="lrow" href="#/contact"><span class="ic-c">${I("mail", "ic-s")}</span><div class="tx"><b>${t("emailTitle")} ${sample}</b><span>${t("emailBody")}</span></div>${I("chevronRight", "ic-s")}</a>
        <a class="lrow" href="#/track"><span class="ic-c">${I("package", "ic-s")}</span><div class="tx"><b>${t("trackYour")}</b><span>${t("trackSub")}</span></div>${I("chevronRight", "ic-s")}</a>
      </div>
      <section class="acc" style="margin-top:12px;border-radius:16px">
        ${acc("report", t("report"), `<p class="t14 muted" style="margin-bottom:12px">${t("reportHelp")}</p>${S.reportSent ? `<p class="mnote" role="status">${t("reportSent")}</p>` : `<div class="fld"><label for="r-no">${t("orderNo")}</label><input class="inp" id="r-no" placeholder="JU-10428"></div><div class="fld"><label for="r-ph">${t("phone")}</label><input class="inp" id="r-ph" type="tel" placeholder="${t("phonePh")}"></div>
          <div class="fld"><span class="lb">${t("whatWrong")}</span><div class="fchips">${t("problems").map((p, i) => `<button class="pill" data-act="prob" data-i="${i}" aria-pressed="${S.prob === i}"><span>${p}</span></button>`).join("")}</div></div>
          <div class="fld"><label for="r-msg">${t("reportDetails")}</label><textarea class="inp" id="r-msg"></textarea></div><button class="btn btn-p btn-block" data-act="report">${t("sendReport")}</button>`}`)}
        ${acc("where", t("whereDeliver"), `<p style="margin-bottom:10px">${t("whereBody")}</p>${zones.map(z => `<div class="lrow" style="min-height:48px"><span class="tx"><b class="t16">${esc(z.name.replace(" (local)", ""))}</b></span>${P(z.fee)}</div>`).join("")}<span class="tag tag-sample">${t("sampleData")}</span>`)}
        ${acc("returns", t("returnsTitle"), t("returns").map(x => `<p style="margin-bottom:8px">${x}</p>`).join(""))}
      </section></div>${footer()}</main>`;
  }

  /* ---------- Overlays ---------- */
  function ovHTML() {
    const o = S.ov;
    if (o === "search") {
      const q = S.search.trim().toLowerCase();
      const res = q ? FAMS.filter(f => `${full(f)} ${catName(f.category)}`.toLowerCase().includes(q)) : [];
      const row = f => { const s = bySku.get(selSku(f)).s, p = parts(f); return `<div class="srow"><a href="#/p/${f.id}?s=${s.sku}" data-act="close" style="display:contents"><img src="${s.image}" alt=""><span class="tx"><b>${esc(p.main)}</b><span>${esc(p.sub)} · ${s.size}</span>${P(s.price)}</span></a>${qs(s.sku)}</div>`; };
      const popular = FAMS.filter(f => f.bestSeller).slice(0, 4);
      return `<div class="scrim" data-act="close"></div><div class="sheet full top" role="dialog" aria-modal="true" aria-label="${t("searchLabel")}">
        <div class="sh-h"><label class="sfield">${I("search", "ic-s")}<input data-search type="search" enterkeyhint="search" placeholder="${t("searchPh")}" value="${esc(S.search)}" aria-label="${t("searchLabel")}">${S.search ? `<button class="ibtn" data-act="sclear" aria-label="${t("clearSearch")}">${I("close", "ic-s")}</button>` : ""}</label><button class="ibtn ibtn-soft" data-act="close" aria-label="${t("close")}">${I("close")}</button></div>
        <div class="sh-b" data-sres>${q ? (res.length ? res.slice(0, 8).map(row).join("") + `<button class="btn btn-s btn-block" style="margin-top:14px" data-act="sall">${t(res.length === 1 ? "seeOne" : "seeAll", { count: res.length })}</button>` : `<div class="empty" style="padding:32px 8px"><h2 class="h-sec">${t("none", { q: esc(S.search) })}</h2><p class="muted">${t("emptyBody")}</p></div>`)
          : `<span class="sk">${t("popular")}</span>${popular.map(row).join("")}<span class="sk">${t("byCategory")}</span>${tiles("mtiles")}`}</div></div>`;
    }
    /* Menu and cart: the desktop side drawer (src/components/ui/SlideOver.tsx), from the right on
       every device: blue then green colour panels, then the drawer, then its contents in a stagger.
       [data-di] marks the staggered items; --i is their order, capped at 6 as on the site. */
    const di = (() => { let n = 0; return () => `data-di style="--i:${Math.min(n++, 6)}"`; })();
    const drawer = (label, inner) => `<div class="scrim dscrim" data-act="close"></div>${S.reduce ? "" : `<div class="dlayer dl-blue" aria-hidden="true"></div><div class="dlayer dl-green" aria-hidden="true"></div>`}<div class="drawer" role="dialog" aria-modal="true" aria-label="${label}" data-swipe>${inner}</div>`;
    const closeBtn = `<button class="ibtn ibtn-soft dclose" data-act="close" aria-label="${t("close")}">${I("close")}</button>`;
    if (o === "menu") return drawer(t("menu"), `
      <div class="sh-h">${logo()}<span style="flex:1"></span>${closeBtn}</div>
      <div class="sh-b"><button class="hsearch" ${di()} data-act="open" data-ov="search">${I("search", "ic-s")}<span>${t("searchPh")}</span></button>
        <span class="sk" ${di()}>${t("byCategory")}</span><div ${di()}>${tiles("mtiles")}</div>
        <nav class="mlist"><a href="#/shop" data-act="close" ${di()}>${I("store")}${t("allProducts")}${I("chevronRight", "ic-s end")}</a><a href="#/track" data-act="close" ${di()}>${I("truck")}${t("trackOrder")}${I("chevronRight", "ic-s end")}</a><a href="#/contact" data-act="close" ${di()}>${I("message")}${t("contactUs")}${I("chevronRight", "ic-s end")}</a>
        <button data-act="open" data-ov="lang" ${di()}>${I("globe")}${t("language")}<span class="end">${t("langName")}${I("chevronRight", "ic-s")}</span></button></nav>
        <p class="mnote" ${di()}>${t("announcements")[1]}</p></div>`);
    if (o === "cart") {
      const n = cartCount();
      return drawer(t("yourCart"), `
        <div class="sh-h"><h2 class="h-sec">${t("yourCart")} <span class="t14 muted" style="font-family:var(--sans);font-weight:400">${t(n === 1 ? "itemsOne" : "itemsMany", { count: n })}</span></h2>${closeBtn}</div>
        <div class="sh-b" style="padding-top:0">${n ? S.cart.map(l => line(l).replace('<div class="line"', `<div class="line" ${di()}`)).join("") : `<div ${di()}>${emptyCart()}</div>`}</div>
        ${n ? `<div class="sh-f" style="flex-direction:column;gap:6px"><div class="cfoot" data-di style="--i:${Math.min(S.cart.length, 6)}"><div class="sum"><div><span class="w6">${t("subtotal")}</span>${P(cartTotal())}</div></div><p class="t14 muted">${t("feeNote")}</p><a class="btn btn-p btn-block" href="#/checkout/1" data-act="close">${t("checkout")}${I("arrowRight", "ic-s")}</a><a class="tlink" style="justify-content:center" href="#/cart" data-act="close">${t("viewFullCart")}</a></div></div>` : ""}`);
    }
    if (o === "filter") {
      const d = S.draft, n = shopList(d).length;
      const brands = D.brands.filter(b => FAMS.some(f => f.brand === b.slug && inCat(f, d.cat)));
      const shownB = S.allBrands ? brands : brands.slice(0, 8);
      return `<div class="scrim" data-act="close"></div><div class="sheet side-panel" role="dialog" aria-modal="true" aria-label="${t("filters")}"><div class="grab"></div>
        <div class="sh-h"><h2 class="h-sec">${t("filters")}</h2><button class="ibtn ibtn-soft" data-act="close" aria-label="${t("close")}">${I("close")}</button></div>
        <div class="sh-b"><div class="fgroup"><h3>${t("category")}</h3><div class="rs-strip">${rsegHTML({ key: "dcat", label: t("category"), act: "dcat", value: d.cat || "", items: [null, ...CAT_ORDER].map(c => ({ v: c || "", label: `${c ? catName(c) : t("allProducts")} <span class="rs-n">${FAMS.filter(f => inCat(f, c)).length}</span>`, attrs: ` data-c="${c || ""}"` })) })}</div></div>
          <div class="fgroup"><h3>${t("sortLabel")}</h3>${gselHTML("dsort", Object.entries(t("sorts")).map(([k, v]) => ({ v: k, text: v })), d.sort, t("sortLabel"), v => { S.draft.sort = v; refreshOv(); })}</div>
          <div class="fgroup"><h3>${t("brand")}</h3><div class="fchips">${shownB.map(b => `<button class="pill" data-act="dbrand" data-b="${b.slug}" aria-pressed="${d.brands.includes(b.slug)}"><span>${esc(b.name)}</span></button>`).join("")}</div>${brands.length > 8 && !S.allBrands ? `<button class="tlink" data-act="allbrands">${t("allBrands")}</button>` : ""}</div></div>
        <div class="sh-f"><button class="btn btn-s" data-act="dclear">${t("clear")}</button><button class="btn btn-p" data-act="dapply">${t(n === 1 ? "showOne" : "showMany", { count: n })}</button></div></div>`;
    }
    if (o === "lang") return `<div class="lang-layer"><div class="lang-card" role="dialog" aria-modal="true" aria-labelledby="lang-t"><img src="assets/s/jojo-usafi.webp" alt="Jojo Usafi">
      <h2 id="lang-t">${t("chooserTitle")}</h2><p class="sub">${STR[S.lang === "en" ? "sw" : "en"].chooserTitle}</p>
      <div class="lchoices">${[["en", "English", STR.en.continueEnglish], ["sw", "Kiswahili", STR.sw.continueSwahili]].map(([k, n, c]) => `<button class="lchoice" lang="${k}" data-act="pick" data-l="${k}" aria-current="${S.lang === k}"><span class="tx"><b>${n}</b>${c}</span><span class="cueb">${I("arrowRight", "ic-s")}</span></button>`).join("")}</div>
      <p class="note2">${STR.en.chooserNote}<br>${STR.sw.chooserNote}</p></div></div>`;
    if (o === "zoom") {
      const f = byId.get(S.route.id) || byId.get("ep01-a"), s = bySku.get(selSku(f)).s;
      return `<div class="zoom" role="dialog" aria-modal="true" aria-label="${t("zoomPhoto")}"><div class="zh"><span class="t14 muted">${t("pinch")}</span><button class="ibtn ibtn-soft" data-act="close" aria-label="${t("closePhoto")}">${I("close")}</button></div><div class="zi" data-zi><img src="${s.image}" alt="${esc(full(f))}"></div></div>`;
    }
    return "";
  }

  /* ---------- render ---------- */
  const root = document.getElementById("app"), ovRoot = document.getElementById("ov");
  let lastY = 0, pbarObs = null, opener = null;
  function screenKey() {
    if (S.ov === "search") return "search"; if (S.ov === "menu") return "menu"; if (S.ov === "cart") return "drawer"; if (S.ov === "filter") return "filter";
    const r = S.route.name; if (r === "p") return "product"; if (r === "checkout") return "checkout" + S.co.step; return r;
  }
  const tell = () => { try { parent.postMessage({ jojo: "route", screen: screenKey(), lang: S.lang }, "*"); } catch {} };

  function render(keepScroll) {
    gselClose(true);
    const r = S.route.name;
    const dockOn = ["home", "shop", "track", "contact", "order"].includes(r);
    document.documentElement.classList.toggle("has-dock", dockOn);
    document.documentElement.classList.toggle("has-abar", (r === "cart" && cartCount() > 0) || r === "checkout");
    document.documentElement.classList.toggle("reduce", S.reduce);
    document.documentElement.lang = S.lang;
    const y = scrollY;
    root.innerHTML = ({ home: homeScreen, shop: shopScreen, p: productScreen, cart: cartScreen, checkout: coScreen, order: orderScreen, track: trackScreen, contact: contactScreen }[r] || homeScreen)() + (dockOn ? dock() : "");
    if (keepScroll) scrollTo({ top: y, behavior: "instant" }); else { scrollTo({ top: 0, behavior: "instant" }); document.documentElement.dataset.head = "shown"; }
    after();
    tell();
  }
  function after() {
    document.querySelectorAll("[data-rail]").forEach(railBehaviour);
    needsPin(); logoLoop();
    document.querySelectorAll("[data-rs]").forEach(s => { rsMeasure(s); rsReveal(s); });
    document.fonts?.ready.then(() => document.querySelectorAll("[data-rs]").forEach(rsMeasure));
    const gal = root.querySelector("[data-gal]");
    if (gal) {
      const f = byId.get(gal.dataset.gal), i = f.sizes.findIndex(z => z.sku === selSku(f));
      gal.scrollLeft = gal.clientWidth * i;
      gal.addEventListener("scroll", () => {
        const k = Math.round(gal.scrollLeft / gal.clientWidth), z = f.sizes[k];
        root.querySelectorAll("[data-dotsfor=gal] i").forEach((d, j) => d.classList.toggle("on", j === k));
        clearTimeout(gal._t); gal._t = setTimeout(() => { if (z && z.sku !== selSku(f) && !gal.parentElement.querySelector(".gal-ghost")) { S.sel[f.id] = z.sku; pdpSize(f, "swipe"); } }, 140);
      }, { passive: true });
    }
    pdpSync();
    pbarObs?.disconnect();
    const add = root.querySelector("[data-addrow]"), bar = root.querySelector("[data-pbar]");
    if (add && bar) { pbarObs = new IntersectionObserver(([e]) => { const show = !e.isIntersecting && e.boundingClientRect.top < 0; bar.classList.toggle("show", show); bar.setAttribute("aria-hidden", !show); bar.querySelector("button").tabIndex = show ? 0 : -1; }); pbarObs.observe(add); }
    document.querySelectorAll("[data-drag]").forEach(dragScroll);
    placePills(root);
  }
  function refreshPdp() { S.ovData.keepSel = true; render(true); S.ovData.keepSel = false; }

  function updateCards(fid) {
    const f = byId.get(fid);
    document.querySelectorAll(`[data-card="${fid}"]`).forEach(el => {
      // Focus stays on the same control in the new card (the size button, a chip, the bar).
      const a = el.contains(document.activeElement) ? document.activeElement : null;
      const keep = !a ? null : a.matches(".gsel-t") ? ".gsel-t" : a.matches(".chip") ? `.chip[data-sku="${a.dataset.sku}"]` : a.matches(".qs-add, .qs-dec, .pc-name") ? `.${a.className.split(" ")[0]}` : null;
      const tmp = document.createElement("div"); tmp.innerHTML = card(f, { badge: el.hasAttribute("data-bs") });
      const fresh = tmp.firstElementChild; el.replaceWith(fresh);
      fitCards(fresh);
      // FamilyCard: the price slides up into place (200ms) and the new photo fades in (160ms).
      fresh.querySelector(".pc-amt > .price:not(.pc-w)")?.classList.add("swap");
      fresh.querySelector(".pc-frame img")?.classList.add("fadein");
      if (keep) fresh.querySelector(keep)?.focus({ preventScroll: true });
    });
  }
  function updateBadges(pop) {
    const n = cartCount();
    document.querySelectorAll("[data-badge]").forEach(b => { b.textContent = n; b.hidden = !n; if (pop && n) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); } });
  }
  function addToCart(sku, q = 1) {
    const { s } = bySku.get(sku); if (!s.inStock) return;
    const l = S.cart.find(x => x.sku === sku);
    if (l) l.qty = Math.min(s.available, l.qty + q); else S.cart.push({ sku, qty: Math.min(q, s.available) });
    persist(); updateBadges(true); announce(t("added"));
  }
  function announce(msg) { let r = document.getElementById("live"); r.textContent = ""; setTimeout(() => { r.textContent = msg; }, 30); }

  /* Overlays: the page behind never scrolls. */
  function lock(on) { document.documentElement.classList.toggle("locked", on); }
  function openOv(name, from) {
    if (S.ov && S.ov !== name) { closeOv(true); }
    if (name === "filter") { S.draft = JSON.parse(JSON.stringify(S.shop)); S.allBrands = false; }
    if (name === "search") S.search = S.shop.q && S.route.name === "shop" ? S.shop.q : "";
    opener = from || document.activeElement; S.ov = name; lock(true);
    ovRoot.innerHTML = `<div class="ov${isDrawer(name) ? " ov-drawer" : ""}">${ovHTML()}</div>`;
    const ov = ovRoot.firstElementChild;
    requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add("open")));
    // After the opening has played, updates (a quantity change in the cart) must not replay the stagger.
    clearTimeout(ov._settle); ov._settle = setTimeout(() => ov.classList.add("settled"), S.reduce ? 200 : 1500);
    setTimeout(() => {
      const box = ov.querySelector("[role=dialog]");
      const target = ov.querySelector("[data-search]") || box;
      if (target === box) box.tabIndex = -1;
      target?.focus({ preventScroll: true });
    }, S.reduce ? 30 : 120);
    ov.querySelectorAll("[data-drag]").forEach(dragScroll);
    requestAnimationFrame(() => ov.querySelectorAll("[data-rs]").forEach(s => { rsMeasure(s); rsReveal(s); }));
    tell();
  }
  /* An open panel is redrawn after a change, but its Rubber Segments are kept (so a thumb can
     finish travelling) and focus stays on the dropdown that was used. */
  function refreshOv() {
    const ov = ovRoot.firstElementChild; if (!ov) return;
    const body = ov.querySelector(".sh-b"), y = body?.scrollTop || 0;
    const keep = new Map([...ov.querySelectorAll("[data-rs]")].map(s => [s.dataset.rs, s]));
    const strips = new Map([...keep.values()].map(s => [s.dataset.rs, s.parentElement.scrollLeft]));
    const fk = document.activeElement?.closest?.(".gsel-t")?.dataset.key;
    ov.innerHTML = ovHTML(); const b2 = ov.querySelector(".sh-b"); if (b2) b2.scrollTop = y;
    ov.querySelectorAll("[data-rs]").forEach(n => {
      const old = keep.get(n.dataset.rs), at = +n.dataset.at;
      if (!old) return rsMeasure(n);
      n.replaceWith(old); old.parentElement.scrollLeft = strips.get(n.dataset.rs) || 0;
      if (+old.dataset.at !== at) rsTravel(old, at);
    });
    if (fk) ov.querySelector(`.gsel-t[data-key="${fk}"]`)?.focus({ preventScroll: true });
  }
  const isDrawer = name => name === "menu" || name === "cart";
  function closeOv(instant) {
    const ov = ovRoot.firstElementChild; const was = S.ov; S.ov = null;
    if (!ov) { lock(false); return; }
    ov.classList.remove("open");
    const done = () => { if (!S.ov && ovRoot.firstElementChild === ov) { ovRoot.innerHTML = ""; lock(false); } };
    // Drawer leave: 420ms accelerating (globals.css .slide-over-panel); other panels 240ms.
    if (instant) { ovRoot.innerHTML = ""; } else setTimeout(done, S.reduce ? 170 : isDrawer(was) ? 440 : was === "filter" ? 300 : 250);
    if (!instant) { opener?.focus?.({ preventScroll: true }); tell(); }
    return was;
  }

  /* ---------- routing ---------- */
  function parse() {
    const h = location.hash.replace(/^#\/?/, "") || "home";
    const [path, qs] = h.split("?");
    const q = Object.fromEntries(new URLSearchParams(qs || ""));
    const [name, id] = path.split("/");
    return { name: name || "home", id: id || null, q };
  }
  function onRoute() {
    const r = parse();
    if (r.name === "categories") return;
    if (S.ov) closeOv(true), lock(false);
    const prev = S.route.name, hard = S.hard;
    S.route = r; S.hard = false;
    if (r.name === "shop") { const fresh = prev !== "shop" || hard; S.shop.cat = r.q.cat || null; S.shop.brands = r.q.brand ? [r.q.brand] : []; S.shop.q = r.q.q || ""; S.shop.page = Math.max(1, parseInt(r.q.page, 10) || 1); if (fresh) S.shop.sort = "best"; else if (root.querySelector("[data-results]")) return shopSoft(); }
    if (r.name === "checkout") { S.co.step = Math.min(3, Math.max(1, +r.id || 1)); if (!S.cart.length) seedCart(); }
    if (r.name === "p") S.pdpQty = 1;
    if (r.name === "track" && r.q.no) { S.track.no = r.q.no; S.track.shown = true; }
    if (r.name === "track" && !r.q.no) S.track.shown = false;
    if (r.name === "contact" && r.q.open) S.open[r.q.open] = true;
    render();
  }
  function seedCart() { S.cart = [{ sku: "EP01-A02", qty: 1 }, { sku: "EP05-A03", qty: 2 }, { sku: "EP09-A07", qty: 3 }]; persist(); }
  const go = h => { if (location.hash === h) onRoute(); else location.hash = h; };

  /* ---------- events ---------- */
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href^='#']");
    const el = e.target.closest("[data-act]");
    if (a && a.getAttribute("href") === "#categories") { e.preventDefault(); document.getElementById("categories")?.scrollIntoView({ behavior: S.reduce ? "instant" : "smooth" }); return; }
    // On the shop, the wide category bar filters in place: its thumb travels, then the results fade.
    const cn = e.target.closest(".catnav .rs-i");
    if (cn && S.route.name === "shop") { e.preventDefault(); catPick(cn); return; }
    // A link inside a drawer: the drawer slides away while the page changes behind it.
    if (!el) { if (a && S.ov) { if (isDrawer(S.ov)) closeOv(); else { closeOv(true); lock(false); } } return; }
    const act = el.dataset.act, d = el.dataset;
    if (act === "close") { if (a) { if (isDrawer(S.ov)) closeOv(); else { closeOv(true); lock(false); } return; } e.preventDefault(); closeOv(); return; }
    e.preventDefault();
    switch (act) {
      case "open": openOv(d.ov, el); break;
      case "size": { const f = byId.get(d.f); if (S.sel[f.id] === d.sku && selSku(f) === d.sku) break; S.sel[f.id] = d.sku; if (S.route.name === "p" && S.route.id === f.id && !el.closest(".pc")) pdpSize(f, "chip"); else updateCards(f.id); break; }
      // The product page's add row and bottom bar (AddToCartButton, PdpAddBar): patched in place.
      case "painc": { const sku = el.closest("[data-sku]").dataset.sku, { s } = bySku.get(sku), q = qtyOf(sku); if (q) { if (q < s.available) addToCart(sku); } else S.pdpQty = Math.min(s.available, 20, (S.pdpQty || 1) + 1); pdpSync(); syncQty(sku); break; }
      case "padec": { const sku = el.closest("[data-sku]").dataset.sku, l = S.cart.find(x => x.sku === sku); if (l) { l.qty -= 1; if (l.qty <= 0) S.cart = S.cart.filter(x => x !== l); persist(); updateBadges(); announce(t("inCart", { count: l.qty })); pdpSync(); syncQty(sku); if (!qtyOf(sku)) el.closest("[data-addrow]")?.querySelector(".pa-btn")?.focus({ preventScroll: true }); } else { S.pdpQty = Math.max(1, (S.pdpQty || 1) - 1); pdpSync(); } break; }
      case "paadd": { const sku = el.closest("[data-sku]").dataset.sku; if (qtyOf(sku)) { openOv("cart", el); break; } addToCart(sku, S.pdpQty || 1); S.pdpQty = 1; pdpSync(); syncQty(sku); break; }
      // The quantity bar: patched in place (never re-rendered); only the bar being used animates.
      case "add": addToCart(d.sku); syncQty(d.sku, el.closest(".qs")); break;
      case "dec": { const l = S.cart.find(x => x.sku === d.sku); if (!l) break; l.qty -= 1; if (l.qty <= 0) S.cart = S.cart.filter(x => x !== l); persist(); updateBadges(); syncQty(d.sku, el.closest(".qs")); announce(t("inCart", { count: l.qty })); break; }
      case "addq": { addToCart(d.sku, S.pdpQty || 1); S.pdpQty = 1; refreshPdp(); break; }
      case "pq": { const s = bySku.get(selSku(byId.get(S.route.id))).s; S.pdpQty = Math.max(1, Math.min(s.available, (S.pdpQty || 1) + +d.d)); refreshPdp(); break; }
      case "qty": {
        const l = S.cart.find(x => x.sku === d.sku); if (!l) break;
        const apply = () => { l.qty += +d.d; if (l.qty <= 0) S.cart = S.cart.filter(x => x !== l); persist(); updateBadges(); if (S.ov) refreshOv(); if (["cart", "checkout"].includes(S.route.name) || (S.route.name !== "p" && !S.ov)) render(true); else { syncQty(d.sku); pdpSync(); } };
        // A removed line folds away (height and opacity, 220ms) so the lines below glide up instead of jumping.
        const line = el.closest(".line");
        if (l.qty + +d.d <= 0 && line && !S.reduce) { const h = line.offsetHeight; line.style.overflow = "hidden"; line.animate([{ height: h + "px", opacity: 1 }, { height: "0px", opacity: 0, paddingTop: "0px", paddingBottom: "0px", borderBottomWidth: "0px" }], { duration: 220, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards" }).onfinish = apply; }
        else apply();
        break;
      }
      case "lang": { if (d.l === S.lang) break; const seg = el.closest("[data-rs]"); if (!seg) { setLang(d.l); break; } rsTravel(seg, +d.rsI); rsPending(seg, +d.rsI, S.reduce ? 200 : 420, () => setLang(d.l)); break; }
      case "pick": { closeOv(true); lock(false); setLang(d.l); break; }
      case "cat": catPick(el); break;
      case "sbrand": { const b = S.shop.brands; S.shop.brands = b.includes(d.b) ? b.filter(x => x !== d.b) : [...b, d.b]; S.shop.page = 1; history.replaceState(null, "", shopHash()); shopSoft(); break; }
      case "page": goPage(+d.p, el); break;
      case "dens": setDens(+d.n); break;
      case "gsel": if (gsKeyOpen) break; if (gs && gs.trigger === el) gselClose(); else gselOpen(el); break;
      case "gpick": gselPick(+d.i); break;
      case "clearq": go("#/shop"); break;
      case "dcat": S.draft.cat = d.c || null; S.draft.brands = []; refreshOv(); break;
      case "dsort": S.draft.sort = d.s; refreshOv(); break;
      case "dbrand": { const b = S.draft.brands; S.draft.brands = b.includes(d.b) ? b.filter(x => x !== d.b) : [...b, d.b]; refreshOv(); break; }
      case "allbrands": S.allBrands = true; refreshOv(); break;
      case "dclear": S.draft = { ...S.draft, cat: null, brands: [], sort: "best" }; refreshOv(); break;
      // The sheet leaves first; then only the results change (160ms fade), as on the site.
      case "dapply": { S.shop = { ...S.draft, page: 1 }; closeOv(); history.replaceState(null, "", shopHash()); S.route = parse(); setTimeout(shopSoft, S.reduce ? 170 : 290); break; }
      case "sclear": S.search = ""; refreshOv(); document.querySelector("[data-search]")?.focus(); break;
      case "sall": { const q = S.search; closeOv(true); lock(false); go(`#/shop?q=${encodeURIComponent(q)}`); break; }
      case "acc": S.open[d.k] = !S.open[d.k]; { const body = el.nextElementSibling, open = S.open[d.k]; el.setAttribute("aria-expanded", open); body.dataset.open = open; body.inert = !open; } break;
      case "video": { const v = document.createElement("video"); v.src = "assets/s/surfex-demo.mp4"; v.controls = true; v.autoplay = true; v.muted = true; v.playsInline = true; v.setAttribute("aria-label", t("surfexVideo")); el.replaceWith(Object.assign(document.createElement("div"), { className: "video" })); document.querySelector(".video:not(button)").append(v); break; }
      case "remember": S.co.remember = !S.co.remember; render(true); break;
      case "zone": S.co.zone = d.z; S.co.err.zone = null; render(true); break;
      // Either/or choices (Rubber Segment): the thumb travels; nothing else is redrawn.
      case "time": if (S.co.time !== d.t) { S.co.time = d.t; rsTravel(el.closest("[data-rs]"), +d.rsI); } break;
      case "pay": if (S.co.pay !== d.p) { S.co.pay = d.p; rsTravel(el.closest("[data-rs]"), +d.rsI); const note = root.querySelector("[data-pay-note]"); if (note) { note.textContent = { cash: t("cashNote"), digital: t("digitalNote") }[d.p]; note.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" }); } } break;
      case "costep": go(`#/checkout/${d.n}`); break;
      // Place Order waits for the shop: the Lattice loader sits over its label (the button keeps its size).
      case "conext": if (S.co.step === 3) pending(el, S.reduce ? 500 : 900, coNext); else coNext(); break;
      case "copy": { const sp = el.querySelector("[data-copy]"); sp.textContent = t("copied"); setTimeout(() => { sp.textContent = t("copy"); }, 1500); break; }
      case "track": pending(el, S.reduce ? 400 : 650, () => { S.track.shown = true; render(true); }); break;
      case "trackagain": S.track.shown = false; render(true); break;
      case "prob": S.prob = +d.i; render(true); break;
      case "report": S.reportSent = true; render(true); break;
    }
  });
  document.addEventListener("input", e => {
    const el = e.target;
    if (el.matches("[data-search]")) {
      S.search = el.value; const pos = el.selectionStart, before = [...document.querySelectorAll("[data-sres] .srow .qs")].map(q => q.dataset.qs).join();
      refreshOv(); const n = document.querySelector("[data-search]"); n.focus(); n.setSelectionRange(pos, pos);
      // New results fade in place (Animated List, stationary: 380ms, 22ms apart), never pop in.
      const rows = [...document.querySelectorAll("[data-sres] .srow")];
      if (!S.reduce && rows.map(r => r.querySelector(".qs")?.dataset.qs).join() !== before) rows.forEach((r, i) => r.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: Math.min(i, 6) * 22, easing: LIST_SPRING, fill: "backwards" }));
    }
    if (el.dataset.co) { S.co[el.dataset.co] = el.value; }
    if (el.dataset.tr) { S.track[el.dataset.tr] = el.value; }
  });
  document.addEventListener("keydown", e => {
    if (gselKey(e)) return;
    // Rubber Segment radios: arrow keys, Home and End move the choice (and focus) along the row.
    const ri = e.target.closest?.('.rs[role="radiogroup"] > .rs-i');
    if (ri && ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      const items = [...ri.parentElement.querySelectorAll(":scope > .rs-i")], i = items.indexOf(ri);
      const n = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : Math.max(0, Math.min(items.length - 1, i + (["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : -1)));
      if (n !== i) { items[n].focus(); items[n].click(); }
      return;
    }
    if (e.key === "Escape" && S.ov) { e.preventDefault(); closeOv(); }
    if (e.key === "Enter" && e.target.matches("[data-search]") && S.search.trim()) { const q = S.search; closeOv(true); lock(false); go(`#/shop?q=${encodeURIComponent(q)}`); }
    if (e.key === "Tab" && S.ov) { const box = ovRoot.querySelector("[role=dialog]"); if (!box) return; const f = [...box.querySelectorAll("button, a, input, textarea")].filter(x => !x.disabled && x.offsetParent); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
  });
  // Drawers follow a rightward swipe and close past 80px (as useSwipeClose on the site); otherwise spring back.
  let sw = null;
  document.addEventListener("touchstart", e => { const d = e.target.closest?.("[data-swipe]"); if (!d || !S.ov || S.reduce) return; const p = e.touches[0]; sw = { d, x: p.clientX, y: p.clientY, dx: 0, on: false }; }, { passive: true });
  document.addEventListener("touchmove", e => {
    if (!sw) return; const p = e.touches[0], dx = p.clientX - sw.x, dy = p.clientY - sw.y;
    if (!sw.on) { if (dx > 10 && dx > Math.abs(dy) * 1.4) sw.on = true; else if (Math.abs(dy) > 10 || dx < -10) { sw = null; return; } }
    if (sw.on) { sw.dx = Math.max(0, dx); sw.d.style.transition = "none"; sw.d.style.transform = `translateX(${sw.dx}px)`; }
  }, { passive: true });
  document.addEventListener("touchend", () => {
    if (!sw) return; const { d, dx, on } = sw; sw = null; if (!on) return;
    if (dx > 80) { d.style.transition = ""; d.style.transform = ""; closeOv(); return; }
    d.style.transition = "transform 240ms cubic-bezier(.2,.8,.2,1)"; d.style.transform = ""; setTimeout(() => { d.style.transition = ""; }, 260);
  });
  // Touches on the dimmed page are absorbed, so the page behind cannot scroll.
  document.addEventListener("touchmove", e => { if (S.ov && !e.target.closest(".sh-b, .zi, [data-drag]")) e.preventDefault(); }, { passive: false });
  document.addEventListener("wheel", e => { if (S.ov && !e.target.closest(".sh-b, .zi")) e.preventDefault(); }, { passive: false });

  function coNext() {
    const c = S.co; c.err = {};
    if (c.step === 1) {
      if (!c.name.trim()) c.err.name = t("nameNeeded");
      if (!/^0[67]\d{8}$/.test(c.phone.replace(/\s+/g, ""))) c.err.phone = t("invalidPhone");
      if (Object.keys(c.err).length) { render(true); document.querySelector(".fld.err .inp")?.focus(); return; }
      go("#/checkout/2"); return;
    }
    if (c.step === 2) {
      if (!c.zone) c.err.zone = true;
      if (!c.directions.trim()) c.err.directions = t("directionsPh");
      if (Object.keys(c.err).length) { render(true); document.querySelector(".fld.err")?.scrollIntoView({ block: "center", behavior: "instant" }); return; }
      go("#/checkout/3"); return;
    }
    S.order = { name: c.name, phone: c.phone, lines: S.cart.map(l => ({ ...l })), zone: zoneOf(), pay: c.pay, directions: c.directions };
    S.cart = []; persist(); go("#/order");
  }
  function setLang(l) { if (!STR[l]) return; S.lang = l; persist(); if (S.ov) { const o = S.ov; closeOv(true); render(true); openOv(o); } else render(true); }

  /* Rails: custom scrollbar (approved for the Curated Shelf) and position dots. */
  function railBehaviour(r) {
    const bar = r.nextElementSibling?.matches("[data-sbar]") ? r.nextElementSibling : null;
    const dots = r.dataset.dots ? root.querySelector(`[data-dotsfor="${r.dataset.dots}"]`) : null;
    const upd = () => {
      if (bar) { const w = r.clientWidth / r.scrollWidth, x = r.scrollLeft / r.scrollWidth; const th = bar.firstElementChild; th.style.width = w * 100 + "%"; th.style.left = x * 100 + "%"; }
      if (dots) { const items = r.children, k = Math.round(r.scrollLeft / (items[0].offsetWidth + 10)); [...dots.children].forEach((d, j) => d.classList.toggle("on", j === Math.min(k, items.length - 1))); }
    };
    r.addEventListener("scroll", upd, { passive: true }); upd();
    if (bar) bar.addEventListener("pointerdown", e => {
      const rect = bar.getBoundingClientRect(); const move = ev => { r.scrollLeft = ((ev.clientX - rect.left) / rect.width) * r.scrollWidth - r.clientWidth / 2; };
      move(e); bar.setPointerCapture(e.pointerId); bar.onpointermove = move; bar.onpointerup = () => { bar.onpointermove = null; };
    });
  }
  /* Mouse drag on swipe rows (touch already swipes natively). */
  function dragScroll(el) {
    if (el._drag) return; el._drag = true;
    let x0 = 0, s0 = 0, moved = false, down = false;
    el.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") return; down = true; moved = false; x0 = e.clientX; s0 = el.scrollLeft; el.style.scrollSnapType = "none"; });
    addEventListener("pointermove", e => { if (!down) return; const dx = e.clientX - x0; if (Math.abs(dx) > 4) moved = true; el.scrollLeft = s0 - dx; });
    addEventListener("pointerup", () => { if (!down) return; down = false; el.style.scrollSnapType = ""; });
    el.addEventListener("click", e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  }

  /* ArrowSwap motion. Plays once, forward only, 620ms, cubic-bezier(.45,0,.2,1).
     Never on leave or on load, and it cannot restart while it plays.
     Mouse or pen: only a real move into the arrow's own area (arrow + 9px), held for 80ms.
     Touch: once per tap on the tile (a touch that turns into a scroll does nothing).
     Keyboard: once when the tile receives visible focus. Reduced motion: no movement. */
  const SWAP = { ms: 620, ease: "cubic-bezier(.45,0,.2,1)", intent: 80 };
  function playSwap(el) {
    if (!el || !el.isConnected || el.dataset.playing || S.reduce) return;
    const g = el.querySelector("g"); if (!g?.animate) return;
    el.dataset.playing = "1";
    (window.__swaps ||= []).push({ at: Math.round(performance.now()), label: el.closest("[data-swaphost]")?.textContent.trim() }); // read by tools/motion.mjs
    const to = el.classList.contains("h") ? "translate(24px, 0px)" : "translate(24px, -24px)";
    const a = g.animate([{ transform: "translate(0px, 0px)" }, { transform: to }], { duration: SWAP.ms, easing: SWAP.ease });
    const done = () => { delete el.dataset.playing; el.dataset.plays = (+el.dataset.plays || 0) + 1; };
    a.onfinish = done; a.oncancel = done;
  }
  let hoverSwap = null, hoverT = 0, tap = null;
  document.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") {
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) { clearTimeout(tap.t); tap = null; }
      return;
    }
    // Content scrolling or re-rendering under a still pointer sends moves with no movement: not a hover.
    if (!e.movementX && !e.movementY) return;
    const hit = e.target.closest?.("[data-swap]") || null;
    if (hit === hoverSwap) return;
    clearTimeout(hoverT); hoverSwap = hit;
    if (hit) hoverT = setTimeout(() => { if (hoverSwap === hit) playSwap(hit); }, SWAP.intent);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { clearTimeout(hoverT); hoverSwap = null; });
  document.addEventListener("pointerdown", e => {
    if (e.pointerType !== "touch") return;
    const el = e.target.closest?.("[data-swaphost]")?.querySelector("[data-swap]"); if (!el) return;
    tap = { el, x: e.clientX, y: e.clientY, played: false };
    tap.t = setTimeout(() => { if (tap?.el === el) { tap.played = true; playSwap(el); } }, SWAP.intent);
  }, { passive: true });
  document.addEventListener("pointerup", e => { if (e.pointerType === "touch" && tap) { clearTimeout(tap.t); if (!tap.played) playSwap(tap.el); tap = null; } });
  document.addEventListener("pointercancel", () => { if (tap) { clearTimeout(tap.t); tap = null; } });
  document.addEventListener("focusin", e => { const host = e.target.closest?.("[data-swaphost]"); if (host && host.matches(":focus-visible")) playSwap(host.querySelector("[data-swap]")); });

  /* Header gets out of the way while browsing on phones; returns on the way up. */
  addEventListener("scroll", () => {
    const y = scrollY, dy = y - lastY; lastY = y;
    if (!isPhone() || S.route.name === "checkout" || S.ov) return;
    const h = document.documentElement;
    if (y < 80) h.dataset.head = "shown"; else if (dy > 6) h.dataset.head = "hidden"; else if (dy < -6) h.dataset.head = "shown";
  }, { passive: true });
  setInterval(() => { const b = document.querySelector("[data-ann]"); if (!b || S.reduce) return; S.annIdx++; b.style.opacity = 0; setTimeout(() => { b.textContent = t("announcements")[S.annIdx % 2]; b.style.opacity = 1; }, 220); }, 6000);

  /* Messages from the viewer around the frame. */
  addEventListener("message", e => {
    const m = e.data; if (!m || m.jojo !== "cmd") return;
    if (m.lang && m.lang !== S.lang) { S.lang = m.lang; persist(); }
    if (typeof m.reduce === "boolean") { S.reduce = m.reduce; persist(); }
    if (m.top) { S.top = m.top; persist(); }
    if (m.resetCart) { S.cart = []; persist(); }
    if (m.screen) return showScreen(m.screen);
    if (S.ov) { const o = S.ov; closeOv(true); render(true); openOv(o); } else render(true);
  });
  function showScreen(k) {
    const need = ["drawer", "cart", "checkout1", "checkout2", "checkout3"];
    if (need.includes(k) && !S.cart.length) seedCart();
    if (k === "order" && !S.order) { S.order = { name: SAMPLE.name, phone: SAMPLE.phone, lines: [{ sku: "EP01-A02", qty: 1 }, { sku: "EP05-A03", qty: 2 }, { sku: "EP09-A07", qty: 3 }], zone: zones[0], pay: "cash", directions: SAMPLE.directions }; S.cart = []; persist(); }
    if (k === "checkout2" || k === "checkout3") { Object.assign(S.co, { name: S.co.name || SAMPLE.name, phone: S.co.phone || SAMPLE.phone, directions: S.co.directions || SAMPLE.directions, zone: S.co.zone || (k === "checkout3" ? zones[0]?.slug : S.co.zone), err: {} }); }
    const map = { home: "#/home", search: "#/home", menu: "#/home", shop: "#/shop", filter: "#/shop", product: "#/p/ep01-a?s=EP01-A02", drawer: "#/p/ep01-a?s=EP01-A02", cart: "#/cart", checkout1: "#/checkout/1", checkout2: "#/checkout/2", checkout3: "#/checkout/3", order: "#/order", track: "#/track", contact: "#/contact" };
    if (S.ov) { closeOv(true); lock(false); }
    S.hard = true; // a screen chosen in the viewer always starts fresh, at the top
    go(map[k] || "#/home");
    const ov = { search: "search", menu: "menu", filter: "filter", drawer: "cart" }[k];
    if (ov) setTimeout(() => openOv(ov), 30);
  }

  addEventListener("hashchange", onRoute);
  addEventListener("resize", () => { clearTimeout(window._rz); window._rz = setTimeout(() => { if (!S.ov) render(true); }, 120); });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches && saved.reduce === undefined) S.reduce = true;
  onRoute();
  try { parent.postMessage({ jojo: "ready" }, "*"); } catch {}
})();
