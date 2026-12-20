# React Bits catalogue for the staff admin redesign

ADMIN-UI R1 · research only, no site code changed · surveyed 20 Dec 2026 on `10c343c2`.

**In short:** of the 239 free React Bits components, about a dozen suit a calm, readable staff workspace. They are mostly the small "Micro" controls: tooltips, switches, hold-to-confirm, status glyphs, rolling numbers, toasts, radios, checkboxes and number scrubbers. Nearly all backgrounds, cursor effects and 3D galleries are wrong for a tool staff use all day on cheap phones. The licence allows using them inside our own app.

## How this was surveyed

- **Every free component.** The component index (`https://reactbits.dev/get-started/index`) lists exactly **239** entries: Text Animations 33, Animations 39, Components 49, Micro 50, Backgrounds 68. The rendered left navigation has the same 239 links, so no Pro items were mixed in. React Bits Pro was ignored. In headless Chromium no promo dialog stayed open after Escape. Nothing was signed up for or bought.
- **Source for each one.** The registry URL `https://reactbits.dev/r/<Name>-TS-TW.json` still works: **239 of 239** resolved. Three use upper-case acronyms: `ASCIIText`, `GradientASCII`, `CRTWarp`. Every source was scanned for:
  - dependencies;
  - WebGL or canvas use and continuous animation loops;
  - reduced-motion handling;
  - keyboard handlers and ARIA roles.
  The priority components were also read by hand.
- **Already installed:** `motion`, `gsap`, `ogl`. Anything else is flagged ⚠. About 37 components import **Hugeicons** (`@hugeicons/react`, `@hugeicons/core-free-icons`), which we don't install. That's an easy swap for our own `Icon` (marked "icons*"). Heavier extras: `three` (6), `@react-three/*` (1), `matter-js` (2), `vgpu` (2), `@use-gesture/react` (1), `@gsap/react` (2). None of the recommended components need them.
- **Columns:**
  - *Cost* is DOM, Canvas 2D or **WebGL**. A browser allows only about 16 live WebGL canvases, so a WebGL piece can never appear once per list row.
  - *A11y*: kb = keyboard, sr = screen-reader roles/labels, rm = honours reduced motion.
  - *Effort* is S (under half a day, mostly restyling), M (about a day: icon swap, our tokens, tests) or L (rework).

## Candidates for the admin

### Sidebar and navigation
| Component | What it does | Admin use | Deps | Cost | A11y | Effort | Verdict |
|---|---|---|---|---|---|---|---|
| [Warm Tooltip](https://reactbits.dev/micro/warm-tooltip) | First tooltip waits; neighbours then open instantly | Collapsed-sidebar rail labels; icon-only buttons (filters, sign out, close) | motion | DOM | kb Esc ✓ · role=tooltip + aria-describedby ✓ · rm ✓ · not on touch (fine) | S | **Use** |
| [Gradual Blur](https://reactbits.dev/animations/gradual-blur) | Soft blur at a scroll edge | Sidebar list and wide-table scroll edges on desktop | none | DOM, stacked `backdrop-filter` (GPU-heavy on phones) | decorative, hidden ✓ · static | S | **Use** (desktop, ≤4 layers; phones keep today's mask fade) |
| [Staggered Menu](https://reactbits.dev/components/staggered-menu) | Full menu with staggered items | Phone navigation sheet items | gsap | DOM | kb ✓ · no rm | M | Maybe (our Sheet already slides) |
| [Line Sidebar](https://reactbits.dev/components/line-sidebar) | List shifts toward the pointer | Sidebar | none | DOM | pointer only, no rm | S | Avoid |
| [Pill Nav](https://reactbits.dev/components/pill-nav) / [Card Nav](https://reactbits.dev/components/card-nav) / [Dock](https://reactbits.dev/components/dock) | Marketing-style nav bars | Top or bottom nav | none / icons* | DOM | kb ✓ | M | Avoid (bottom nav and sidebar already work; adds a second idiom) |

### Overview: KPI and stat cards
| Component | What it does | Admin use | Deps | Cost | A11y | Effort | Verdict |
|---|---|---|---|---|---|---|---|
| [Counter](https://reactbits.dev/components/counter) | Odometer digits roll to each new value; locale and currency formats | KPI headline numbers; new-order badge count | none | DOM, rAF only while rolling | digits are aria-hidden: **add an sr-only value** · rm ✓ | S | **Use** |
| [Count Up](https://reactbits.dev/text-animations/count-up) | Counts from one number to another | Same as Counter | motion | DOM | rm ✓ | S | Maybe (our `CountTo` already does this) |
| [Spotlight Card](https://reactbits.dev/components/spotlight-card) | Soft light follows the pointer and catches the card edge | KPI and stat cards, overview tiles | none | DOM + rAF on hover only | decorative, hidden ✓ · rm ✓ · nothing on touch | S | **Use** (low intensity, ambient off) |
| [Border Glow](https://reactbits.dev/components/border-glow) | Mesh-gradient border glow toward the pointer | KPI cards | none | DOM + rAF | no keyboard state, **no rm** | S | Avoid (Spotlight Card's edge glow covers it) |
| [Slosh Gauge](https://reactbits.dev/micro/slosh-gauge) | Liquid level meter you can drag | Stock level on the product editor (one per page) | none | **WebGL** | role=meter/slider ✓ · kb ✓ · rm partial | M | Maybe (single use only; **never in Inventory rows**) |
| [Stepper](https://reactbits.dev/components/stepper) | Multi-step flow with a gliding indicator | Catalogue Sync first-run setup | icons* | DOM | aria-current=step ✓ · live region ✓ | M | Maybe |

### Status and feedback
| Component | What it does | Admin use | Deps | Cost | A11y | Effort | Verdict |
|---|---|---|---|---|---|---|---|
| [Status Mark](https://reactbits.dev/micro/status-mark) | Glyph morphs: idle ring → progress arc → tick or error | Glyph inside order status chips; sync and job rows; "saving" state | motion | DOM (SVG) | role=status or img + spoken label ✓ · rm ✓ | S | **Use** |
| [Swipe Toast](https://reactbits.dev/micro/swipe-toast) | Toast with a time-left fuse, swipe down to dismiss | Save, undo and error toasts (restyle today's A2 toast) | motion, icons* | DOM | role=status polite ✓ · Esc ✓ · pauses on hover ✓ · rm ✓ | M | **Use** |
| [Fuse Button](https://reactbits.dev/micro/fuse-button) | After the action, Undo stays on a burning fuse | Resolve issue, switch off staff, remove photo, discard draft | icons* | DOM (CSS) | sr status ✓ · Esc = undo ✓ · **add rm rule** | M | **Use** |
| [Call Chip](https://reactbits.dev/micro/call-chip) | **AI "tool call" chip** with a timer, not a phone call | At most a "sync running" chip | icons* | DOM | role=status, aria-busy ✓ | S | Maybe. Not for customer phones: use a plain `tel:` button |
| [Bell Toggle](https://reactbits.dev/micro/bell-toggle) | Pill toggle that rings a bell | "New-order alerts" switch, if that feature is built | motion, icons* | DOM | aria-pressed ✓ · rm ✓ | S | Maybe (later) |

### Irreversible actions
| Component | What it does | Admin use | Deps | Cost | A11y | Effort | Verdict |
|---|---|---|---|---|---|---|---|
| [Hold Button](https://reactbits.dev/micro/hold-button) | Hold to confirm; fill rises, snaps back if released | Final button in the Cancel order, Delivery failed and Discard draft sheets; remove staff | none | DOM + rAF while held | Space/Enter hold ✓ · Esc ✓ · hint via aria-describedby ✓ · live result ✓ · rm ✓ | M | **Use** (always with a visible "Hold to cancel" hint) |
| [Slide Commit](https://reactbits.dev/micro/slide-commit) | Slide to confirm; spins while working, then a done pill | Phone "Record payment and complete" | motion, icons* | DOM | role=slider + valuetext ✓ · End key ✓ · rm ✓ | M | Maybe (one gesture pattern is easier to learn; prefer Hold Button) |

### Forms and inputs
| Component | What it does | Admin use | Deps | Cost | A11y | Effort | Verdict |
|---|---|---|---|---|---|---|---|
| [Squish Switch](https://reactbits.dev/micro/squish-switch) | Switch whose thumb stretches and squashes | Compare toggle, website section switches, product visibility, staff on/off | motion | DOM | role=switch ✓ · kb ✓ · rm ✓ | S | **Use** |
| [Jelly Radio](https://reactbits.dev/micro/jelly-radio) | Radio chips; the chosen one swells | Payment method, cancel and failed reasons, invite role, sort options | motion | DOM | radiogroup + arrow keys ✓ · rm ✓ | S | **Use** |
| [Spring Check](https://reactbits.dev/micro/spring-check) | Checkbox with a spring fill, tick and optional strike-through | Filter-panel checkboxes; order picking checklist (strike when packed) | motion, icons* | DOM | role=checkbox on a button (Space/Enter native) ✓ · rm ✓ | S | **Use** |
| [Scrub Field](https://reactbits.dev/micro/scrub-field) | Number chip: drag to scrub, tap to type | Receive and count stock, low-stock threshold, amend quantities | motion | DOM | role=spinbutton + arrows/Home/End ✓ · rm ✓ · touch slack ✓ | M | **Use** (whole numbers; prices stay typed fields) |
| [Ghost Complete](https://reactbits.dev/micro/ghost-complete) | Composer with inline ghost suggestions (Tab to accept) | List-toolbar search autocomplete; staff notes | motion, icons* | DOM | kb ✓ · aria ✓ · rm ✓ | L (it's a message composer) | Maybe |
| [Trim Range](https://reactbits.dev/micro/trim-range) | Pick a range on a waveform (audio) | Overview custom date range drawn over daily sales bars (`samples`) | motion, icons* | DOM | role=group, arrow keys ✓ · rm ✓ · remove audio parts | L | Maybe |
| [Chapter Rail](https://reactbits.dev/micro/chapter-rail) | Video chapter scrubber with thumbnails | Settings section nav (as asked) | motion | DOM | role=slider ✓ | L | **Avoid**: a scrubber is the wrong control for section links; use a link list with scroll-spy plus Rubber Segment on phones |
| [Rewrite Diff](https://reactbits.dev/micro/rewrite-diff) | Word-by-word accept/reject of a rewrite | Website "review before publish" | motion, icons* | DOM | role=group/status ✓ · rm ✓ | L | Maybe |
| [Code Slots](https://reactbits.dev/micro/code-slots) | One-time-code input | None today; staff 2-step sign-in later | motion, icons* | DOM | aria ✓ · rm ✓ | S | Maybe (later) |
| [Elastic Slider](https://reactbits.dev/components/elastic-slider) / [Wake Slider](https://reactbits.dev/micro/wake-slider) / [Comet Dial](https://reactbits.dev/micro/comet-dial) / [Option Wheel](https://reactbits.dev/components/option-wheel) | Novel sliders and dials | Thresholds, numbers | icons* / none | DOM / 2D | mixed | M | Avoid (typed or scrubbed numbers are clearer for staff) |

### Lists, media and content entrances
| Component | What it does | Admin use | Deps | Cost | A11y | Effort | Verdict |
|---|---|---|---|---|---|---|---|
| [Swipe Row](https://reactbits.dev/micro/swipe-row) | Row swipes open to reveal actions; a full swipe deletes | Phone order cards (Call, Next step), staff and zone rows | motion, icons* | DOM | kb opens drawer ✓ · rm ✓ | M | Maybe (turn full-swipe delete off; keep the same actions visible elsewhere, since hidden gestures are hard for new staff) |
| [Masonry](https://reactbits.dev/components/masonry) | Springy masonry grid with lightbox | Media Library photo grid | icons* | DOM | kb ✓ | M | Maybe |
| [Animated Content](https://reactbits.dev/animations/animated-content) / [Fade Content](https://reactbits.dev/animations/fade-content) | Wrappers that reveal content on scroll or mount | Page sections, empty states | gsap | DOM | rm ✓ | S | Maybe (A1 `Reveal`/`Appear` already do this; copy only the plain fade + 8 px, never blur or 3D) |

### Sign-in and workspace background
| Component | What it does | Admin use | Deps | Cost | A11y | Effort | Verdict |
|---|---|---|---|---|---|---|---|
| [Pattern Waves](https://reactbits.dev/backgrounds/pattern-waves) (adapted) | Lit halftone surface moving like silk | Sign-in background; today also behind the workspace | ogl | **WebGL**, continuous | decorative · rm handled in our adaptation | n/a | **Use on sign-in only**; take it out of the working screens (battery, cheap phones) |
| [Dark Veil](https://reactbits.dev/backgrounds/dark-veil) / [Soft Aurora](https://reactbits.dev/backgrounds/soft-aurora) / [Silk](https://reactbits.dev/backgrounds/silk) | Calm WebGL backdrops | Sign-in alternative | none | **WebGL**, continuous | decorative | S | Avoid (Pattern Waves already fills this slot) |

## Already adapted: is the newer "Updated" version worth refreshing?

The live navigation marks Branched Menu, Glide Select, Lattice Loader, Rubber Segment and Count Up as **Updated**, and Activity Ribbon, Context Meter and Time Wheel as **New**. The ten saved sources in `docs/reference/reactbits/` (from 18–19 Dec) are **byte-for-byte identical** to today's registry. So for those, the "Updated" version is the one we already have.

| Component | Where used | Refresh? |
|---|---|---|
| Branched Menu (Updated) | Admin sidebar tree | **No.** Today's source uses buttons and `onSelect`; ours uses real links with `aria-current`, reduced motion and our tokens. Refreshing would lose link semantics. |
| Glide Select (Updated) | Admin dropdowns, checkout area | **No.** The saved copy is today's version. |
| Rubber Segment (Updated) | Segmented controls | **No.** Same version. |
| Lattice Loader (Updated) | Page and button loaders | **No.** It gained done/error states and a timer; the admin's A2 button states already cover result feedback. |
| Animated List | Admin lists (A2 keyed mode) | No (same version). A2's own exit/stagger change requests matter more. |
| Activity Ribbon (New) | Overview trend scrub | No (same version). |
| Context Meter (New) | Admin breakdown bars | No (same version). |
| Magic Bento | Admin card hover glow only | No. Consider retiring it for Spotlight Card, so there's one hover-light style. |
| Star Border | Storefront call to action | No. Keep it off the admin (too decorative for work screens). |
| Pattern Waves | Admin background | No source change. Limit it to sign-in (see above). |
| Time Wheel (New) | Checkout delivery time | No (same version). Admin use only if staff ever edit delivery times. |
| Logo Loop | Storefront brand strip | No. New wave/arc/orbit layouts aren't wanted. |

## Avoid (grouped)

_Appendix to follow in the final version._

## Licence

_To follow._

## Proposed visual direction and first 12

_To follow._
