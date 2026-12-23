/**
 * The native reviewer's pack (docs/content/SW-REVIEW-SHOPPER.md and .html): only the NEW
 * shopper-facing phrases of the storefront redesign, in plain words, for a native Kiswahili speaker
 * who is not technical. Built by build-shopper-pack.mjs; pictures by capture-shopper-shots.mjs.
 *
 * No wording is copied here. Each row points at a row of redesign.mjs as "source:key"
 * (app = the dictionaries, home = the Home page's copy, mockup = the approved mockup). The builder
 * reads the English and Kiswahili live, and stops if a shopper-facing redesign row is missing
 * here or is listed twice. Admin-only rows (`audience: "admin"` in redesign.mjs) are left out.
 *
 * Row fields:
 * - `where`: where the shopper meets it, in plain words.
 * - `example`: values for {placeholders}, so the reviewer reads a real sentence. The filled-in parts
 *   are highlighted as "the shop fills this in".
 * - `around`: shows a short word inside the text around it, e.g. "{from}–{to} {phrase} {total}".
 * - `heard`: read aloud by the phone for shoppers who cannot see the screen, not shown.
 * - `shot`: a picture made by capture-shopper-shots.mjs (shown once, above its group).
 */

export const TITLE = "Kiswahili check: new words in the Jojo Usafi shop";

/**
 * Open questions, asked first. Each is a function of `sw(ref, values)` and `en(ref, values)`, which
 * return today's wording, so a question never quotes a stale phrase.
 */
export const QUESTIONS = [
  (sw, en) => `**Does “${sw("app:product.leftShort", { count: 3 })}” say “only 3 left”?** On phones the small product cards have room for only a very short note in the corner of the photo. ` +
    `We wanted “Zimebaki 3”, but it is too long for that corner (it breaks onto two lines). So the small card now says “${sw("app:product.leftShort", { count: 3 })}”, ` +
    `while the product page still says the full “${sw("app:product.onlyLeft", { count: 3 })}”. ` +
    `If it does not read well, what would you write? It must be no longer than “${sw("app:product.soldOut")}” (sold out), which uses the same corner. “Ni 3 tu” would also fit.`,
  (sw) => `**When only one is left**, the product page says “${sw("app:product.onlyLeft", { count: 1 })}”. Should it be “Imebaki 1 tu”? ` +
    `(The small card's “${sw("app:product.leftShort", { count: 1 })}” does not have this problem.)`,
  (sw, en) => `**“${sw("app:shop.paging.prev")}” and “${sw("app:shop.paging.next")}” on their own**, for “${en("app:shop.paging.prev")}” and “${en("app:shop.paging.next")}” page. ` +
    "They agree with *ukurasa* (page), but that word is not on the button. Do they read naturally alone? They are not on a screen yet, so now is the easy time to change them.",
  (sw) => `**The delivery rider is *msafirishaji*** (not *dereva*). For example, checkout says “${sw("app:checkout.paymentCashNote")}” Is that natural for the person on a motorbike who brings the order?`,
  (sw, en) => `**The Home page video:** “${sw("home:videoPlay")}” for “${en("home:videoPlay")}”, and “${sw("home:videoError")}” if it cannot play ` +
    `(the English adds “press Play”). Natural, or would you say “Tazama video”?`,
  (sw, en) => `**“${sw("mockup:pinch")}”** for “${en("mockup:pinch")}”, a hint on the big product photo. Natural?`,
];

/** A caption per picture (capture-shopper-shots.mjs). Plain words, never quoting wording. */
export const SHOT_CAPTIONS = {
  "card-low": "Small product cards on a phone, 3 in a row. Top left of the first photo: the note that only a few are left.",
  "card-nophoto": "A small product card for a size we have no photo of (this one is also sold out).",
  "shop-top": "Above the list of products: which products you are seeing, how many per page, and per row.",
  "shop-bottom": "Below the list: the page buttons. The arrows are read aloud.",
  "track-empty": "Track an order, after pressing the button with both boxes empty.",
  "contact-empty": "Contact, report a problem: sent without a choice and without details.",
};

/** The phrases, by where a shopper meets them. */
export const PLACES = [
  {
    title: "Small product cards and the list of products",
    note: "Built, not on the live site yet. The pictures are from the shop's test pages.",
    rows: [
      { ref: "app:product.leftShort", example: { count: 3 }, shot: "card-low",
        where: "Small product cards on phones (3 in a row): the orange note in the top-left corner of the photo when only a few are left. It must stay very short (question 1)." },
      { ref: "app:product.noPhoto", shot: "card-nophoto", where: "On a product card when we have no photo of that size." },
      { ref: "app:shop.paging.of", around: "{from}–{to} {phrase} {total}", example: { from: 1, to: 12, total: 48 }, shot: "shop-top",
        where: "Above and below the products: which ones you are looking at." },
      { ref: "app:shop.paging.page", around: "{phrase} {page} / {pages}", example: { page: 1, pages: 4 }, shot: "shop-top",
        where: "Top of the list on phones: the page you are on." },
      { ref: "app:shop.paging.pageSize", example: { n: 24 }, where: "The choice of how many products to show on one page." },
      { ref: "app:shop.paging.perPage", heard: true, where: "The name of that choice." },
      { ref: "app:shop.paging.perRow", heard: true, where: "The buttons that choose how many products sit in one row." },
      { ref: "app:shop.paging.rowSize", heard: true, example: { n: 3 }, where: "Each of those buttons." },
      { ref: "app:shop.paging.previousPage", heard: true, shot: "shop-bottom", where: "The arrow back to the page before." },
      { ref: "app:shop.paging.nextPage", heard: true, shot: "shop-bottom", where: "The arrow on to the next page." },
      { ref: "app:shop.paging.top", heard: true, where: "The page buttons above the products." },
      { ref: "app:shop.paging.bottom", heard: true, where: "The page buttons below the products." },
      { ref: "app:shop.paging.results", heard: true, where: "The part of the page that holds the products." },
      { ref: "app:shop.paging.loading", where: "Under the spinning circle while the next page of products loads." },
    ],
  },
  {
    title: "The product page",
    note: "Built, not on the live site yet.",
    rows: [
      { ref: "app:product.photoOf", heard: true, example: { n: 1, total: 4 }, where: "Which photo you are looking at, when a product has several." },
      { ref: "app:product.noDescription", where: "In the Description (*Maelezo*) section, when the shop has not written one yet." },
    ],
  },
  {
    title: "The Home page video",
    note: "The Surfex video on the Home page. Built, not on the live site yet.",
    rows: [
      { ref: "home:videoPlay", heard: true, where: "The play button, read aloud with the video's name." },
      { ref: "home:videoPause", heard: true, where: "The same button while the video plays." },
      { ref: "home:videoMute", heard: true, where: "The sound button while the video plays (also shown when a mouse points at it)." },
      { ref: "home:videoUnmute", heard: true, where: "The same sound button when the sound is off." },
      { ref: "home:videoSilent", where: "Written on the sound button when the video has no sound at all." },
      { ref: "home:videoError", where: "Shown if the video cannot play." },
    ],
  },
  {
    title: "Track an order",
    note: "Built, not on the live site yet.",
    rows: [
      { ref: "app:track.stageDone", heard: true, where: "Read after each step of the order that is finished." },
      { ref: "app:track.stageNow", heard: true, where: "Read after the step the order is at now." },
      { ref: "app:track.stageNext", heard: true, where: "Read after each step the order has not reached." },
      { ref: "app:track.cancelledNote", where: "Shown when the order was cancelled." },
      { ref: "app:issue.orderRequired", shot: "track-empty", where: "Under “Order number” when it is left empty (here and on the Contact page's problem form)." },
      { ref: "app:issue.phoneRequired", shot: "track-empty", where: "Under “Phone number” when it is left empty (here and on the Contact page's problem form)." },
    ],
  },
  {
    title: "Contact: report a problem",
    note: "Built, not on the live site yet.",
    rows: [
      { ref: "app:issue.kindRequired", shot: "contact-empty", where: "Under “What went wrong?” when no choice is made." },
      { ref: "app:issue.messageRequired", shot: "contact-empty", where: "Under “Details” when it is left empty." },
    ],
  },
  {
    title: "Checkout and the thank-you page",
    rows: [
      { ref: "app:checkout.paymentCashNote", where: "Checkout, when you choose to pay cash on delivery." },
      { ref: "app:confirmation.subtitle", example: { name: "Amina", phone: "0712 345 678" }, where: "The thank-you line after ordering." },
    ],
  },
  {
    title: "Ready, but not on a screen yet",
    note: "Words for parts of the new design that are still being built. Changing them now costs nothing.",
    rows: [
      { ref: "app:shop.paging.prev", where: "Button at the bottom of the list of products: the page before." },
      { ref: "app:shop.paging.next", where: "Button at the bottom of the list of products: the next page." },
      { ref: "app:shop.paging.more", where: "Button to show more products." },
      { ref: "app:product.addShort", where: "The short “Add” on a product's button that puts it in the cart." },
      { ref: "mockup:filter", where: "The button beside the categories that opens the filters." },
      { ref: "mockup:allBrands", where: "In the filters, under the first 8 brands." },
      { ref: "mockup:pinch", where: "Hint on the big product photo (question 6)." },
      { ref: "mockup:nameNeeded", where: "Checkout, under “Full name” when it is left empty." },
      { ref: "mockup:blurbs.kitchen", where: "Home page and menu: the short line on the Kitchen picture." },
      { ref: "app:admin.activity.fields.pack_type", where: "Product page details: the kind of pack (bottle, jerrycan…)." },
    ],
  },
];
