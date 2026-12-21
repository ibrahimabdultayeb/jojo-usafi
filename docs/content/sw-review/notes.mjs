/**
 * The content specialist's notes for the Kiswahili review sheet: where each
 * string appears, which strings the slice reports singled out, and suggested
 * rewordings. Suggestions are proposals for the native reviewer, never applied
 * to the app here.
 */

/** Plain-words location, first match wins. */
const PLACES = [
  [/^adminOverview\.briefing\./, "Overview → Today in brief (top of the page)"],
  [/^adminOverview\.alerts\./, "Overview → Alerts card"],
  [/^adminOverview\.weekly\./, "Overview → This week card"],
  [/^admin\.more\.items\.progress\./, "More menu → Progress link"],
  [/^admin\.more\.items\.reorder\./, "More menu → Reorder list link"],
  [/^adminProgress\.verdicts\./, "Progress → scorecard, Verdict column (also Overview)"],
  [/^adminProgress\.states\./, "Progress → week status labels"],
  [/^adminProgress\.reasons\./, "Progress → scorecard, Why column"],
  [/^adminProgress\.samples\./, "Progress → Why column, when a week has too little data"],
  [/^adminProgress\.notes\./, "Progress → notes under a week"],
  [/^adminProgress\.holidays\./, "Progress → holiday names in notes"],
  [/^adminProgress\.groups\./, "Progress → measure group headings"],
  [/^adminProgress\.metrics\./, "Progress → measure names"],
  [/^adminProgress\.page\./, "Progress → page heading and scorecard"],
  [/^adminProgress\.changes\.items\./, "Progress → What changed, list of things that happened"],
  [/^adminProgress\.changes\./, "Progress → What changed"],
  [/^adminProgress\.records\.kinds\./, "Progress → Records and streaks, streak names and help"],
  [/^adminProgress\.records\./, "Progress → Records and streaks"],
  [/^adminProgress\.service\./, "Progress → Deliveries by zone and reason"],
  [/^adminGoals\./, "Progress → Goals panel (also Overview)"],
  [/^adminSpeed\.(hours|tab|note|open|closed|from|to|next|edit|save|saved|invalid|conflict|saveFailed|missing|day)$/, "Store Settings → Hours tab"],
  [/^adminSpeed\./, "Progress → Order speed"],
  [/^adminReorder\.(edit|close|defaultLead|cover|supplier|inherit|save|saved|failed)$/, "Reports → Reorder list → lead-time settings"],
  [/^adminReorder\.(slow|slowNote|last|never|value|unknown)$/, "Reports → Reorder list → Slow movers"],
  [/^adminReorder\./, "Reports → Reorder list"],
  [/^adminRhythm\./, "Reports → Regular customers"],
  [/^journey\.campaigns\./, "Website Journey → names of the places a tagged link is posted"],
  [/^journey\.share\./, "Website Journey → Share a tracked link panel"],
  [/^journey\.(linked|taggedLink|tagged|taggedHint|untagged|withOrder|noTagged|rate\w+)$/, "Website Journey → Sessions by tagged link"],
  [/^journey\.exitPages\./, "Website Journey → Where visitors leave, page names"],
  [/^journey\.(exits|exitsHint|noExits)$/, "Website Journey → Where visitors leave"],
  [/^journey\.(abandoned|abandonedHint|allSessions|reachedCheckout|notSent|noAbandoned)$/, "Website Journey → Started checkout but did not send"],
  [/^journey\.opportunities\.(flags|rules)\./, "Website Journey → Products → Opportunities, flags and How this is counted"],
  [/^journey\.opportunities\./, "Website Journey → Products → Opportunities tab"],
  [/^journey\./, "Website Journey → Buying steps, Split by"],
  [/^admin\.activity\./, "Activity Log → entry and field names"],
];

export function where(key) {
  return PLACES.find(([pattern]) => pattern.test(key))?.[1] ?? "Admin";
}

/** Strings the slice reports asked the reviewer to look at first. */
export const FLAGGED = new Set([
  // S1: new terms outside the glossary, and the holidays.
  "adminProgress.states.beforeClean", "adminProgress.page.beforeClean", "adminProgress.reasons.beforeClean",
  "adminProgress.states.covered", "adminProgress.page.counted",
  ...["newYear", "zanzibarRevolution", "goodFriday", "easterMonday", "karume", "union", "workers", "sabaSaba",
    "naneNane", "nyerere", "independence", "christmas", "boxingDay", "eidAlFitr", "eidAlAdha", "maulid"].map(name => `adminProgress.holidays.${name}`),
  // S1/S3: the reasons on today's screens.
  "adminProgress.reasons.tooFewCount", "adminProgress.reasons.tooFewOrdersMany", "adminProgress.reasons.tooFewBase",
  "adminProgress.reasons.notTracked", "adminProgress.reasons.notTrading", "adminProgress.reasons.notTradingYet",
  "adminProgress.reasons.inProgress", "adminProgress.notes.typicalShortWeeks", "adminProgress.notes.holidayBefore",
  // S6: noun agreement for one and several orders, comparisons read aloud, stock advice.
  "adminOverview.briefing.waitingOne", "adminOverview.briefing.waitingMany", "adminOverview.briefing.agedOne",
  "adminOverview.briefing.agedMany", "adminOverview.briefing.none", "adminOverview.briefing.one", "adminOverview.briefing.many",
  "adminOverview.briefing.aboveDay", "adminOverview.briefing.belowDay", "adminOverview.briefing.aboveSameDay",
  "adminOverview.briefing.belowSameDay", "adminOverview.briefing.today", "adminOverview.briefing.soon",
  // S8: overdue purchases, the median interval, permission for reminders.
  "adminRhythm.overdue", "adminRhythm.method", "adminRhythm.usual", "adminRhythm.consent", "adminRhythm.noConsent", "adminRhythm.notice",
  // S9: pace, the daily amount still needed, the shorter time target.
  "adminGoals.ahead", "adminGoals.onPace", "adminGoals.behind", "adminGoals.daily", "adminGoals.tomorrow", "adminGoals.today",
  "adminGoals.faster", "adminGoals.lower",
  // S12: "aina ya tatizo" in place of "sababu".
  "adminProgress.service.title", "adminProgress.service.byReason", "adminProgress.service.reason",
  // S13: time and percentile wording, the first hour after reopening.
  "adminSpeed.clock", "adminSpeed.within", "adminSpeed.what", "adminSpeed.most",
  // S14: place names proposed by the worker, not from the glossary.
  "journey.campaigns.wa-chat", "journey.campaigns.wa-order", "journey.campaigns.instagram-bio",
  "journey.campaigns.instagram-post", "journey.campaigns.bag-qr", "journey.campaigns.other",
]);

/** Suggestions where today's Kiswahili says something different from the English: listed first in each table. */
export const WRONG_MEANING = new Set([
  "adminOverview.weekly.smallOrders", "adminOverview.weekly.smallVisits", "adminProgress.records.kinds.stock.name",
  "adminSpeed.clock", "adminSpeed.next",
]);

/** Suggested wording, with the reason in a few words. */
export const SUGGESTIONS = {
  "adminOverview.weekly.smallOrders": ["Wiki moja inahitaji angalau maagizo {needed} yaliyokamilika.", "Now says \"at least one week must have\"; the English means each week needs that many."],
  "adminOverview.weekly.smallVisits": ["Wiki moja inahitaji angalau ziara {needed}.", "Same meaning slip as the line above."],
  "adminOverview.weekly.visits": ["Vipindi vya kutembelea", "The card links to Progress, which names this measure \"Vipindi vya kutembelea\" (see the Visits decision at the top)."],
  "adminOverview.alerts.funnel": ["Angalia hatua za ununuzi", "\"Hatua\" alone is just \"steps\"; the Website Journey panel is \"Hatua za ununuzi\"."],
  "adminProgress.records.kinds.stock.name": ["Siku bila bidhaa inayouzwa zaidi kuisha", "\"Bidhaa bora\" means best-quality products, not best sellers."],
  "adminProgress.metrics.checkoutCompletion": ["Waliotuma agizo", "Customers pay on delivery, so \"malipo\" (payment) misleads; Website Journey calls this step \"Kutuma agizo\"."],
  "adminProgress.metrics.issueRate": ["Matatizo kwa kila maagizo 100", "The admin calls these \"Matatizo ya maagizo\"; \"malalamiko\" means complaints."],
  "adminProgress.metrics.stockOutDays": ["Siku za kuisha, bidhaa 20 zinazouzwa zaidi", "\"20 bora\" reads as the 20 best in quality; What changed already says \"bidhaa 20 zinazouzwa zaidi\"."],
  "adminProgress.metrics.timeToDeliver": ["Muda kutoka kuagiza hadi kufika", "The English counts from placing the order; \"muda wa kufikisha\" sounds like the delivery trip only."],
  "adminProgress.states.partial": ["Wiki isiyokamilika", "More natural; Order speed already says \"wiki zisizokamilika\"."],
  "adminProgress.states.partialDay": ["Siku isiyokamilika", "As above."],
  "adminProgress.page.firstVerdicts": ["Maamuzi yataanza {date}, wiki mbili safi zitakapoweza kulinganishwa.", "Future tense; \"zikiweza\" reads as \"if they can\"."],
  "adminProgress.service.trip": ["Muda wa safari (muda wa kati)", "\"Wastani\" means average; the median is \"muda wa kati\" on Order speed."],
  "adminProgress.service.noTrip": ["Chini ya safari 10 zilizopimwa muda", "Current word order reads oddly."],
  "adminProgress.holidays.nyerere": ["Siku ya Mwalimu Nyerere", "The name usually used for 14 October."],
  "adminGoals.early": ["Bado ni mapema kusema", "Match the Progress verdict \"Bado ni mapema kusema\"."],
  "adminRhythm.unknown": ["Bado ni mapema kusema", "Match the Progress verdict."],
  "adminGoals.asOf": ["Kufikia {date}", "\"Hadi {date}\" reads as \"until {date}\"."],
  "adminGoals.onPace": ["Unaenda sawa na lengo", "\"Uko kwenye mwendo\" is unclear on its own."],
  "adminGoals.daily": ["Zimebaki siku {d}: {n} zaidi kila siku", "\"Zinahitajika\" fixes one noun class; goals count orders (yanahitajika) or minutes. Dropping the verb avoids a wrong agreement."],
  "adminGoals.tomorrow": ["{n} zaidi kufikia kesho", "Same agreement problem as the daily line."],
  "adminGoals.today": ["{n} zaidi leo", "Same agreement problem as the daily line."],
  "adminSpeed.clock": ["Kwa maagizo yaliyowekwa duka likiwa wazi, tunapima muda halisi uliopita. Maagizo mengine yana hadi mwisho wa saa ya kwanza baada ya duka kufunguliwa tena. Tunayahesabu muda huo ukiisha.", "\"Saa ya kwanza ya kazi baada ya kuwekwa\" can read as the first hour after the order was placed."],
  "adminSpeed.within": ["Yaliyothibitishwa ndani ya saa ya kwanza baada ya kufungua", "Clearer that the hour starts when the shop opens."],
  "adminSpeed.next": ["Saa ya kufunga ikiwa kabla ya saa ya kufungua, inahesabiwa kuwa siku inayofuata.", "\"Mapema zaidi\" does not say earlier than what."],
  "adminReorder.pace": ["Mauzo kwa siku", "\"Kwa siku\" alone does not say what is per day."],
  "adminReorder.stocked": ["Akiba inatosha", "\"Stoo\" is slang; the status means there is enough stock."],
  "journey.exitPages./checkout": ["Kamilisha Agizo", "The page's own title on the website; in this list of page names it cannot be mistaken for finishing an order."],
  "journey.opportunities.rules.cleanPending": ["Mitazamo hiyo huhesabiwa baada ya hesabu safi kuanza.", "Progress calls this \"hesabu safi\", not \"uhesabuji safi\"."],
  "journey.opportunities.rules.check": ["Kwa mbili za kwanza, angalia picha, bei ukilinganisha na bidhaa zinazofanana, maelezo kwa lugha zote mbili na ukubwa wa kifurushi. Kwa ya tatu, pokea akiba.", "The stock button everywhere else says \"Pokea akiba\", not \"pokea mzigo\"."],
};

/** Shown in the report as the strings that most need a native speaker, in order. */
export const TOP_TEN = [
  ["adminOverview.weekly.smallOrders", "Says the opposite of the English. Read every week on the Overview."],
  ["adminOverview.briefing.aboveDay", "Stands for the eight comparison endings of the daily briefing; read aloud every morning. Check \"zaidi ya 20 ya kawaida siku ya Jumatatu\"."],
  ["adminOverview.briefing.agedMany", "\"La kwanza\" for the oldest waiting order; read daily."],
  ["adminProgress.verdicts.worse", "With Better, Same and Too early, the verdict words seen on every Progress row and on the Overview. Is \"Imedorora\" too strong?"],
  ["adminSpeed.clock", "The worker's own open question: the first hour after the shop reopens."],
  ["adminProgress.records.kinds.stock.name", "\"Bidhaa bora\" says best quality, not best sellers."],
  ["adminProgress.metrics.checkoutCompletion", "Checkout written as \"malipo\" (payment) though customers pay on delivery; affects several Website Journey lines."],
  ["adminProgress.service.byReason", "\"Aina ya tatizo\" chosen instead of the glossary's \"sababu\" (which also means \"because\")."],
  ["adminGoals.daily", "Noun-class agreement for an amount that can be orders or minutes."],
  ["adminProgress.states.beforeClean", "\"Kabla ya hesabu safi\": a new term with no glossary entry, on every early week."],
];
