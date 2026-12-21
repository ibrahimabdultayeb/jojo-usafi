# JOURNEY-CALM: a calmer Website Journey

**Built and checked locally; every check passed.** Each Website Journey card that used to open with a paragraph of counting rules now opens with **one short line**. The rules sit in a closed **How this is counted** fold at the foot of the card, the same one S16 gave Products → Opportunities. The words a reader sees fell by about two thirds (English 241 → 74, Kiswahili 201 → 68). No number, rule or threshold changed: every rule that was on screen is still there, one tap away. Owner and order staff see the same page, so both were captured, in English and Kiswahili, at 390, 1440 and 2560 px: 192 "before" and 192 "after" pictures. Everything ran on the throwaway local stack `jojo-s15`. The live database and the shared local one were not touched, and nothing was pushed or deployed.

| Commit | What |
| --- | --- |
| `b31910d1` | "Before" pictures and measurements, [shot script](shots.mjs) and [test data](fixture.mjs) |
| `16a5365d` | [Website Journey](../../../src/app/%28admin%29/admin/more/analytics/website-journey/page.tsx), [Share link](../../../src/components/admin/overview/ShareLink.tsx), [styles](../../../src/components/admin/overview/journey.module.css), [English](../../../src/lib/i18n/dictionaries/en.ts) and [Kiswahili](../../../src/lib/i18n/dictionaries/sw.ts) wording |
| `fe034fdd` | First "after" pictures |
| `54cfa0f0` | The closed fold's tap area reaches into the card's padding (phone pages 137 px shorter); [comparison](compare.mjs) keeps old findings apart from new; "after" pictures re-taken |
| `20f485c0` | [Open-fold check](open.mjs): 33 of 33 |

## What changed

One pattern, applied to every card that had rules on screen:

1. **One short line under the heading** says what the card counts.
2. **The rules** go in a closed **How this is counted** fold at the bottom of the card. It starts on the heading's left edge and is 44 px tall (a comfortable tap), with one rule per bullet. On a wide screen the fold's tap area reaches 12 px into the card's bottom padding, so the card grows by little more than one line.

| Card | Before: always on screen | After: on screen | After: in the fold |
| --- | --- | --- | --- |
| Sessions by tagged link | 2 sentences | "Sessions that began on a link made with Share a tracked link." | What the rate is out of (new), and when a rate appears |
| Share a tracked link | 2 sentences | "Copy a link to post; its sessions show under Sessions by tagged link." | (no fold: the form labels already say where, which page and which language) |
| Purchase funnel → buying steps by … | 3 long sentences | "The funnel above, with one row for each group." | The rows add up · fewer than 30 → Other · what each percentage is out of · when a percentage appears |
| Where visitors leave | 2 sentences | "The last page of each session that ended without an order." | What the share is out of (new), and when a share appears |
| Started checkout but did not send | 4 sentences (8 lines on a phone) | "Sessions that added to the cart, opened checkout and sent no order." | Adds without a product page · what Did not send is out of (new) · when a rate appears · why these visitors cannot be contacted |
| Filters (once a source, device, tagged link or zone is chosen) | Both rules, whichever filter was used | Only the rule for the kind of filter in use (one sentence, or both if both kinds are chosen) | (no fold) |
| Products → Opportunities | Already one line + fold (S16) | Unchanged on screen; now built from the same shared parts | Unchanged |

The three "(new)" sentences say what a percentage is out of. They were checked against the code that works each figure out ([campaigns.ts](../../../src/lib/admin/campaigns.ts) and [funnel-split.ts](../../../src/lib/admin/funnel-split.ts)). Every other rule is the old sentence, split apart unchanged, apart from the buying-steps threshold: "and needs at least 30 there" became "A percentage needs at least 30 sessions at the step before", so that it reads on its own as a bullet.

Pictures (each pair is the same card, before → after):
- Abandoned checkout, phone: [before](before/owner-en-390-09-abandoned.jpg) → [after](after/owner-en-390-09-abandoned.jpg) · [opened](open/en-390-abandoned.jpg)
- Buying steps, desktop: [before](before/owner-en-1440-07-funnel.jpg) → [after](after/owner-en-1440-07-funnel.jpg) · [opened](open/en-1440-funnel.jpg)
- Tagged links, Kiswahili phone: [before](before/owner-sw-390-05-tagged.jpg) → [after](after/owner-sw-390-05-tagged.jpg)
- Where visitors leave, Kiswahili 2560: [before](before/owner-sw-2560-08-exits.jpg) → [after](after/owner-sw-2560-08-exits.jpg)
- Filter note with a device chosen: [before](before/owner-en-1440-01-filters-device.jpg) → [after](after/owner-en-1440-01-filters-device.jpg)

## Before and after, in numbers

All figures come from [compare.json](compare.json), worked out by [compare.mjs](compare.mjs) from [before.json](before.json) and [after.json](after.json).

**Words on screen without opening anything** (order staff identical to the Owner):

| Card | English | Kiswahili |
| --- | --- | --- |
| Sessions by tagged link | 36 → 12 | 27 → 9 |
| Share a tracked link | 26 → 13 | 16 → 13 |
| Buying steps (incl. the "Too early to tell" key) | 54 → 13 | 47 → 14 |
| Where visitors leave | 32 → 11 | 26 → 9 |
| Started checkout but did not send | 73 → 15 | 65 → 12 |
| Filter note, device chosen | 20 → 10 | 20 → 11 |
| **Total** | **241 → 74** | **201 → 68** |

**Layout**, across all 192 measured cards per pass:

| Check | Result |
| --- | --- |
| Opening line on the heading's left edge | 72 of 72 (6 cards × 2 roles × 2 languages × 3 sizes), 0 px off. The filter note has no heading; it starts on the card's edge like the dropdowns |
| Fold toggle on the heading's left edge | 60 of 60, 0 px off |
| Fold toggle at least 44 px tall | 60 of 60 (smallest: 44 px) |
| Opening line longest | 2 lines on a phone and at 1440 (Kiswahili, in the half-width tagged and share cards), 1 line at 2560 |
| Words drawn over other words, or sticking out of a card | **0 new**. The 8 findings that remain were already in "before", in the same places (see below) |
| Card or page scrolls sideways | 0 |
| Page errors | 0 before, 0 after |

**Height**, as the sum of all 16 cards' heights (side-by-side cards counted once each):

| | English | Kiswahili |
| --- | --- | --- |
| Phone (390) | 8,719 → 8,582 px (**−137**) | 8,907 → 8,771 px (**−136**) |
| Laptop (1440) | 7,438 → 7,472 px (+34) | 7,535 → 7,609 px (+74) |
| Large screen (2560) | 7,400 → 7,529 px (+129) | 7,460 → 7,570 px (+110) |

On a phone the long paragraphs wrapped to many lines, so folding them away saves more than the fold costs. On wide screens those paragraphs were only one or two lines, so the visible fold row costs a little more than it saves: about 15–35 px per card with a fold. A first version cost more. Letting the closed fold's tap area use the card's empty bottom padding (`54cfa0f0`) brought it down to this.

## Checks

| Check | Result |
| --- | --- |
| Type check (`tsc --noEmit`) | pass |
| Lint on the changed files | pass |
| `npm run i18n:check` | pass: 2,470 keys, English and Kiswahili in sync |
| Unit tests (`vitest run`) | 1,566 of 1,566 |
| Production build (`next build`) against `jojo-s15` | pass |
| [shots.mjs](shots.mjs) before: Owner, then order staff | 16 cards × 12 views each, all in the expected order; test data removed (`cleanedUp: true`) |
| [shots.mjs](shots.mjs) after: Owner and order staff | the same; test data removed |
| [open.mjs](open.mjs): open every new fold by tap (phone), click (wide) and Enter (keyboard) | **33 of 33**: all rules show inside the card with every number filled in, no sideways scroll, each fold closes again; 0 page errors; test data removed |
| Earlier checks that touch this page | The S16 check finds Opportunities' fold as `details`/`summary` inside `#products [data-pane="opportunities"]`, which is unchanged. No other check reads the sentences that moved |

**The 8 findings carried over from "before":** at 1440 and 2560 px, the buying-steps table keeps a hidden step name ("Product view", "Kuangalia bidhaa"…) on each figure for screen readers, while the header row shows the names to everyone else. The measurement reads that hidden label as text drawn over the figure beside it. It is identical in the old build, and the pictures show nothing overlapping, so it is a quirk of the measurement, not a layout fault.

## Kiswahili for native review

As with S14–S16, these are drafts until a native speaker has read them. Most Kiswahili lines are the S14/S15 sentences (themselves still awaiting that review), split apart word for word. These are new or reworded:

| Key | English | Kiswahili (draft) |
| --- | --- | --- |
| `share.intro` | Copy a link to post; its sessions show under Sessions by tagged link. | Nakili kiungo cha kuweka; vipindi vyake vinaonekana chini ya Vipindi kwa kiungo maalum. |
| `taggedRules.base` | Each rate is the share of a link's sessions that placed an order. | Kila asilimia ni sehemu ya vipindi vya kiungo hicho vilivyoweka agizo. |
| `splitLead` | The funnel above, with one row for each group. | Hatua za ununuzi zilizo juu, kila kundi kwenye safu yake. |
| `splitRules.needs` | A percentage needs at least 30 sessions at the step before, with at least 5 that went on and 5 that did not. | Asilimia inahitaji angalau vipindi 30 kwenye hatua iliyotangulia, na angalau 5 vilivyoendelea na 5 visivyoendelea. |
| `exitsRules.base` | Each share is out of all sessions that ended without an order. | Kila asilimia ni ya vipindi vyote vilivyoisha bila agizo. |
| `abandonedLead` | Sessions that added to the cart, opened checkout and sent no order. | Vipindi vilivyoweka bidhaa kikapuni, vikafungua malipo bila kutuma agizo. |
| `abandonedRules.base` | Did not send is out of the sessions that opened checkout with a cart. | Hawakutuma agizo ni asilimia ya vipindi vilivyoanza malipo vikiwa na bidhaa kikapuni. |

The fold's label, "Jinsi inavyohesabiwa", is S16's, now shared by every card.

## Left as it was, and why

- **Sources, devices, landing pages, searches, categories, purchasers.** They had no rule paragraphs to fold; their headings and figures already say what they are.
- **Definitions** under the date. It is already a closed fold, and the Overview page shares it, so it stays as it is.
- **"Too early to tell" reasons on tagged-link rows** ("Only 5 sessions. A rate needs at least 30."). They belong to that row's number, so they stay beside it.
- **"No group has 30 sessions yet…"** above the buying steps. It explains what is on screen right now, so it stays visible when it applies.
- **Possible follow-up, not changed here:** on a phone, the Share card keeps a tall empty slot between Page and Language ([picture](after/staff-en-390-06-share.jpg)). It is space held for the Category or Product picker, so the card does not jump when one appears (S14's choice). It was the same before. It could shrink to one row if that jump is acceptable.

## Files and how to re-run

- [shots.mjs](shots.mjs): every card's picture, words and layout. [fixture.mjs](fixture.mjs) adds the test visits and orders, and removes them at the end.
- [compare.mjs](compare.mjs) → [compare.json](compare.json): the numbers above. It reads files only.
- [open.mjs](open.mjs) → [open.json](open.json) and [open/](open/): opens every fold.
- `before/`, `after/`: 192 pictures each, named `role-language-width-card`.

To repeat on the throwaway stack (the app built with `next build` and started with `next start -p 3187 -H 127.0.0.1`):

```powershell
. ./tmp/s15run/Use-S15Supabase.ps1
node docs/qa/JOURNEY-CALM/shots.mjs after
node docs/qa/JOURNEY-CALM/open.mjs
node docs/qa/JOURNEY-CALM/compare.mjs
```

**Undo:** revert `16a5365d` and delete the one CSS rule `.how:not([open]):last-child` that `54cfa0f0` added. The rest of that commit is QA files. There is no database change, so there is nothing to roll back there.
