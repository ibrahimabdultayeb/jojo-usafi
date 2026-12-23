/**
 * NEW on 23 December 2026: the storefront mobile redesign's phrases, for the native reviewer.
 *
 * Two sources, both read live by build-sw-review.mjs (wording is never copied here):
 * - "app": keys added to src/lib/i18n/dictionaries today (Track Order and Contact build,
 *   docs/qa/REDESIGN-SUPPORT-PAGES/);
 * - "mockup": the new wording of the approved mockup (docs/design/mobile-redesign/src/strings.js,
 *   listed in its NOTES.md). Other workers will move these into the dictionaries as they build
 *   each screen; checking them now means they arrive already reviewed.
 *
 * `check` is the glossary check (docs/qa/CONTENT-08/kiswahili-review.md, "Glossary: canonical
 * Kiswahili terms") and the app's existing wording. `suggestion` is set only where I would change it.
 * These strings are CUSTOMER-FACING, unlike the admin tables above them.
 */
export const REDESIGN_TITLE = "NEW 23 December: storefront redesign phrases (customer-facing)";

/** @type {{ source: "app" | "mockup", key: string, where: string, check: string, suggestion?: string, why?: string }[]} */
export const REDESIGN = [
  // ---- In the app today (Track Order, Contact)
  { source: "app", key: "track.stageDone", where: "Track Order → timeline, read out after a finished stage", check: "Glossary-neutral; *hatua imekamilika* agrees with the N-class *hatua*." },
  { source: "app", key: "track.stageNow", where: "Track Order → timeline, read out after the current stage", check: "*Hatua* as in the existing \"Maana Ya Kila Hatua\"." },
  { source: "app", key: "track.stageNext", where: "Track Order → timeline, read out after a stage not reached", check: "Short on purpose (\"not yet\")." },
  { source: "app", key: "track.cancelledNote", where: "Track Order → result of a cancelled order", check: "*Limeghairiwa* as the existing status `orderStatus.cancelled`; *kufikisha* is the glossary verb for \"deliver to\"." },
  { source: "app", key: "issue.orderRequired", where: "Contact → Report a problem, under Order Number", check: "*Weka* as in \"Weka kikapuni\"; *agizo* (glossary)." },
  { source: "app", key: "issue.phoneRequired", where: "Contact → Report a problem, under Phone Number", check: "Same words as the existing `track.subtitle` (\"…namba ya simu uliyotumia kuagiza\")." },
  { source: "app", key: "issue.kindRequired", where: "Contact → Report a problem, under What Went Wrong?", check: "*Tatizo … lililotokea* agrees with the LI class of *tatizo*." },
  { source: "app", key: "issue.messageRequired", where: "Contact → Report a problem, under Details", check: "Plain; *maelezo* is kept for the field itself, so the message says *eleza*." },

  // ---- New wording in the approved mockup (not yet in the app)
  { source: "mockup", key: "filter", where: "Shop → the Filter button beside the categories", check: "Glossary noun is *kichujio / vichujio*; as a button (a verb) *Chuja* matches the live \"Chuja Na Panga\" (Filter & Sort). OK." },
  { source: "mockup", key: "add", where: "Shop and shelf → the short Add on cards", check: "Short form of the glossary's *Weka kikapuni* (never *Ongeza*). OK; screen readers should still hear the full \"Weka kikapuni\"." },
  { source: "mockup", key: "allBrands", where: "Filter & Sort → under the first 8 brands", check: "*Chapa* = brand, as the live `shop.brand`. OK." },
  { source: "mockup", key: "resultsFor", where: "Shop → heading after a search", check: "*Matokeo ya* (MA class). OK." },
  { source: "mockup", key: "pinch", where: "Product page → hint on the large photo", check: "No glossary entry; the live \"Kuza Picha\" (Zoom Photo) uses the same verb *kukuza*. Please confirm it reads naturally." },
  { source: "mockup", key: "photoOf", where: "Product page → photo position, read out", check: "*kati ya* is the app's established \"of\" (admin \"Ukurasa wa {n} kati ya {total}\"). OK." },
  { source: "mockup", key: "playVideo", where: "Home → Surfex video button", check: "*Cheza* is the usual media verb. The live showroom says \"Tazama kwenye video…\" (watch), so *Tazama Video* is the alternative if the reviewer prefers one verb." },
  {
    source: "mockup", key: "packType", where: "Product page → details list", check: "Glossary known overlap: *aina* already means \"category\", and the same details list shows Category as *Aina*.",
    suggestion: "Kifungashio", why: "\"Aina Ya Kifungashio\" sits next to \"Aina\" (Category) in the same list; *Kifungashio* alone (packaging) is unambiguous.",
  },
  { source: "mockup", key: "rangeOf", where: "Shop → \"1–12 of 48\" above the cards", check: "Same pattern as the admin's \"Inaonyesha {from}–{to} kati ya {total}\". OK." },
  { source: "mockup", key: "perPage", where: "Shop → per-page picker label", check: "OK." },
  { source: "mockup", key: "nPerPage", where: "Shop → per-page picker value", check: "OK." },
  { source: "mockup", key: "perRow", where: "Shop → products-per-row icons, read out", check: "*Mstari* (row/line) as the admin's \"Mstari\". OK." },
  { source: "mockup", key: "nPerRow", where: "Shop → products-per-row choice, read out", check: "OK." },
  { source: "mockup", key: "pages", where: "Shop → the pager, read out", check: "OK." },
  { source: "mockup", key: "page", where: "Shop → a page number, read out", check: "OK." },
  {
    source: "mockup", key: "prevPage", where: "Shop → bottom pager button", check: "The admin pager already uses *Iliyotangulia / Inayofuata*. Grammar: with the noun *ukurasa* (U class) the agreeing forms are *uliotangulia / unaofuata*, as the screen-reader labels below say.",
    suggestion: "Uliotangulia", why: "Agrees with *ukurasa*; or keep the admin's pair everywhere for consistency — please choose one for both admin and shop.",
  },
  {
    source: "mockup", key: "nextPage", where: "Shop → bottom pager button", check: "As Previous.",
    suggestion: "Unaofuata", why: "Agrees with *ukurasa* (see Previous).",
  },
  { source: "mockup", key: "prevPageAria", where: "Shop → pager arrow, read out", check: "U-class agreement correct. OK." },
  { source: "mockup", key: "nextPageAria", where: "Shop → pager arrow, read out", check: "U-class agreement correct. OK." },
  { source: "mockup", key: "noDescription", where: "Product page → Description fold when the shop has none", check: "*Maelezo* = the product description, as the live `product.description`. OK." },
  {
    source: "mockup", key: "nameNeeded", where: "Checkout step 1 → under Full Name", check: "Glossary: Rider = *msafirishaji*; *dereva* (driver) is listed as wording to avoid, and the English says \"rider\".",
    suggestion: "Weka jina lako ili msafirishaji ajue amuulize nani.", why: "Glossary term for the rider.",
  },
  { source: "mockup", key: "thanks", where: "Order Received → thank-you line with the phone number", check: "Natural; keep `{name}` and `{phone}` exactly. OK." },
  { source: "mockup", key: "blurbs.kitchen", where: "Home and menu → Kitchen category tile", check: "*Jikoni* (live category label); *kuondoa mafuta* = degreasers. OK." },
  { source: "mockup", key: "sample", where: "Mockup only → the \"Sample\" tag on example data", check: "Not used in the real build (real data only). No review needed unless it is ever shown." },
];
