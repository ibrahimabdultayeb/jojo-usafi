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

## Quick answers for the surfaces the owner named

| Surface | Recommendation |
|---|---|
| Collapsed-sidebar labels | **Warm Tooltip** on each rail icon (today only a `title` attribute) |
| Sidebar scroll edge | **Gradual Blur** on desktop; phones keep the cheaper mask fade |
| KPI and stat cards | **Spotlight Card** shell + **Counter** for the figure |
| Order status chips | Keep the text chip; add a **Status Mark** glyph (ring, arc, tick, error) |
| Compare toggle and all switches | **Squish Switch** |
| Custom date range | Short term: today's form inside a popover. Later: **Trim Range** over daily sales (Maybe, L) |
| Cancel order and other irreversible steps | **Hold Button** as the final button in the existing sheet |
| Toasts and save confirmations | **Swipe Toast** look inside today's A2 toast queue |
| Undo after an action | **Fuse Button** |
| Phone list rows | Not yet: **Swipe Row** only with full-swipe delete off (Maybe) |
| Customer phone | A plain `tel:` button; **Call Chip** is an AI tool-call chip, not a phone control |
| Checkboxes and radios | **Spring Check**, **Jelly Radio** |
| Number fields (stock, quantities) | **Scrub Field**; prices stay typed |
| Search and autocomplete | Keep today's search; **Ghost Complete** is a Maybe (L) |
| Settings section nav | A link list with scroll-spy (Rubber Segment on phones); **not Chapter Rail** |
| Stock level | Bars, as today, in lists; **Slosh Gauge** only as a single gauge on the product editor (Maybe) |
| Page content entrance and empty states | Keep A1 `Reveal`/`Appear`; Animated Content / Fade Content add nothing we need |
| Sign-in background | Keep **Pattern Waves**, on sign-in only |

### Adapting a "Use" component (applies to all)
- Replace Hugeicons with our `Icon`, and colour props with the admin tokens (`--admin-*`).
- Swap durations and easings for `admin-motion.css` / `motion/tokens.ts`. Under reduced motion, keep the state change as a quick fade.
- Use real form semantics (`button`, `input`, `role="switch"`), keep 44 px targets (48 px on phones), and put any new text in EN and SW, in Title Case.
- Add each adopted component to `THIRD_PARTY_NOTICES.md` with its React Bits link (the licence requires the notice).
- Specific gaps:
  - Counter needs an sr-only value.
  - Fuse Button needs a reduced-motion rule.
  - Hold Button needs a visible "Hold to cancel" / "Shikilia ili kughairi" hint.
  - Gradual Blur: at most 4 layers, desktop only.

## Avoid: why the flashy ones don't belong in a staff tool

- **Cursor effects** (Splash, Blob, Ghost, Glow, Target Cursor, Click Spark, Magnet, Dodge Field…): they follow a mouse, do nothing on phones and distract while typing.
- **3D galleries and carousels** (Dome Gallery, Circular Gallery, Infinite Menu, Flying Posters, Lanyard, Model Viewer…): they show photos rather than data. Several need `three`.
- **WebGL logo and image showpieces** (Neon Logo, Electric Border, Metallic Paint, Sticker Peel…): landing-page eye-candy, GPU-heavy.
- **All 67 other backgrounds**: continuous WebGL drains batteries and sits behind numbers people need to read.
- **Text effects** (Glitch, Decrypted, Scrambled, Shiny, Split Text…): they slow reading. Staff need labels and amounts legible at once.
- **Showy menus** (Gooey Nav, Bubble Menu, Flowing Menu, Dock, Pill Nav…): a second navigation style on top of the one staff know.
- **AI-chat pieces** (Prompt Bar, Agent Gate, Thought Line, Signal Orb…): no matching admin task.
- **Playful novelties** (Shredder, Paper Crumple, Tear Ticket, Sling Button…): fun once, tiring on the hundredth order. A "shredder" for deleting makes destructive actions feel like a game.
- **Wrong control for the job** (Chapter Rail, Comet Dial, Wake Slider, Elastic Slider, Option Wheel, Curved Input, Border Glow): staff need plain links and typed numbers. Border Glow duplicates Spotlight Card and ignores reduced motion.

## Every component, by verdict (all 239)

Each of the 239 free components appears exactly once below.

**Use (new) (12)**  
[Warm Tooltip](https://reactbits.dev/micro/warm-tooltip) · [Gradual Blur](https://reactbits.dev/animations/gradual-blur) · [Counter](https://reactbits.dev/components/counter) · [Spotlight Card](https://reactbits.dev/components/spotlight-card) · [Status Mark](https://reactbits.dev/micro/status-mark) · [Swipe Toast](https://reactbits.dev/micro/swipe-toast) · [Fuse Button](https://reactbits.dev/micro/fuse-button) · [Hold Button](https://reactbits.dev/micro/hold-button) · [Squish Switch](https://reactbits.dev/micro/squish-switch) · [Jelly Radio](https://reactbits.dev/micro/jelly-radio) · [Spring Check](https://reactbits.dev/micro/spring-check) · [Scrub Field](https://reactbits.dev/micro/scrub-field)

**Use (already adapted, keep) (9)**  
[Branched Menu](https://reactbits.dev/micro/branched-menu) · [Glide Select](https://reactbits.dev/micro/glide-select) · [Rubber Segment](https://reactbits.dev/micro/rubber-segment) · [Animated List](https://reactbits.dev/components/animated-list) · [Activity Ribbon](https://reactbits.dev/micro/activity-ribbon) · [Context Meter](https://reactbits.dev/micro/context-meter) · [Lattice Loader](https://reactbits.dev/micro/lattice-loader) · [Magic Bento](https://reactbits.dev/components/magic-bento) · [Pattern Waves](https://reactbits.dev/backgrounds/pattern-waves)

**Maybe (16)**  
[Count Up](https://reactbits.dev/text-animations/count-up) · [Slosh Gauge](https://reactbits.dev/micro/slosh-gauge) · [Stepper](https://reactbits.dev/components/stepper) · [Call Chip](https://reactbits.dev/micro/call-chip) · [Bell Toggle](https://reactbits.dev/micro/bell-toggle) · [Slide Commit](https://reactbits.dev/micro/slide-commit) · [Ghost Complete](https://reactbits.dev/micro/ghost-complete) · [Trim Range](https://reactbits.dev/micro/trim-range) · [Rewrite Diff](https://reactbits.dev/micro/rewrite-diff) · [Code Slots](https://reactbits.dev/micro/code-slots) · [Swipe Row](https://reactbits.dev/micro/swipe-row) · [Masonry](https://reactbits.dev/components/masonry) · [Animated Content](https://reactbits.dev/animations/animated-content) · [Fade Content](https://reactbits.dev/animations/fade-content) · [Staggered Menu](https://reactbits.dev/components/staggered-menu) · [Time Wheel](https://reactbits.dev/micro/time-wheel)

**Avoid: wrong control for the job (7)**  
[Chapter Rail](https://reactbits.dev/micro/chapter-rail) · [Elastic Slider](https://reactbits.dev/components/elastic-slider) · [Wake Slider](https://reactbits.dev/micro/wake-slider) · [Comet Dial](https://reactbits.dev/micro/comet-dial) · [Option Wheel](https://reactbits.dev/components/option-wheel) · [Curved Input](https://reactbits.dev/components/curved-input) · [Border Glow](https://reactbits.dev/components/border-glow)

**Avoid: text effects (32)**  
[Tech Text](https://reactbits.dev/text-animations/tech-text) · [Text Loop](https://reactbits.dev/text-animations/text-loop) · [Masked Heading](https://reactbits.dev/text-animations/masked-heading) · [Particle Text](https://reactbits.dev/text-animations/particle-text) · [Split Flap Text](https://reactbits.dev/text-animations/split-flap-text) · [Warp Text](https://reactbits.dev/text-animations/warp-text) · [Stroke Text](https://reactbits.dev/text-animations/stroke-text) · [Depth Text](https://reactbits.dev/text-animations/depth-text) · [Fold Text](https://reactbits.dev/text-animations/fold-text) · [Echo Text](https://reactbits.dev/text-animations/echo-text) · [Split Text](https://reactbits.dev/text-animations/split-text) · [Blur Text](https://reactbits.dev/text-animations/blur-text) · [Circular Text](https://reactbits.dev/text-animations/circular-text) · [Text Type](https://reactbits.dev/text-animations/text-type) · [Shuffle](https://reactbits.dev/text-animations/shuffle) · [Shiny Text](https://reactbits.dev/text-animations/shiny-text) · [Text Pressure](https://reactbits.dev/text-animations/text-pressure) · [Curved Loop](https://reactbits.dev/text-animations/curved-loop) · [Fuzzy Text](https://reactbits.dev/text-animations/fuzzy-text) · [Gradient Text](https://reactbits.dev/text-animations/gradient-text) · [Falling Text](https://reactbits.dev/text-animations/falling-text) · [Text Cursor](https://reactbits.dev/text-animations/text-cursor) · [Decrypted Text](https://reactbits.dev/text-animations/decrypted-text) · [True Focus](https://reactbits.dev/text-animations/true-focus) · [Scroll Float](https://reactbits.dev/text-animations/scroll-float) · [Scroll Reveal](https://reactbits.dev/text-animations/scroll-reveal) · [ASCII Text](https://reactbits.dev/text-animations/ascii-text) · [Scrambled Text](https://reactbits.dev/text-animations/scrambled-text) · [Rotating Text](https://reactbits.dev/text-animations/rotating-text) · [Glitch Text](https://reactbits.dev/text-animations/glitch-text) · [Scroll Velocity](https://reactbits.dev/text-animations/scroll-velocity) · [Variable Proximity](https://reactbits.dev/text-animations/variable-proximity)

**Avoid: cursor and pointer effects (16)**  
[Glow Cursor](https://reactbits.dev/animations/glow-cursor) · [Swarm Cursor](https://reactbits.dev/animations/swarm-cursor) · [Target Cursor](https://reactbits.dev/animations/target-cursor) · [Ghost Cursor](https://reactbits.dev/animations/ghost-cursor) · [Splash Cursor](https://reactbits.dev/animations/splash-cursor) · [Blob Cursor](https://reactbits.dev/animations/blob-cursor) · [Pixel Trail](https://reactbits.dev/animations/pixel-trail) · [Ribbons](https://reactbits.dev/animations/ribbons) · [Image Trail](https://reactbits.dev/animations/image-trail) · [Crosshair](https://reactbits.dev/animations/crosshair) · [Click Spark](https://reactbits.dev/animations/click-spark) · [Magnet](https://reactbits.dev/animations/magnet) · [Dodge Field](https://reactbits.dev/micro/dodge-field) · [Cursor Grid](https://reactbits.dev/animations/cursor-grid) · [Ripple Distortion](https://reactbits.dev/animations/ripple-distortion) · [Line Sidebar](https://reactbits.dev/components/line-sidebar)

**Avoid: logo and image showpieces (23)**  
[Neon Logo](https://reactbits.dev/animations/neon-logo) · [Crystalized Ball](https://reactbits.dev/animations/crystalized-ball) · [Electric Logo](https://reactbits.dev/animations/electric-logo) · [Dither Veil](https://reactbits.dev/animations/dither-veil) · [Elastic Mesh](https://reactbits.dev/animations/elastic-mesh) · [Halftone Reveal](https://reactbits.dev/animations/halftone-reveal) · [Electric Border](https://reactbits.dev/animations/electric-border) · [Laser Flow](https://reactbits.dev/animations/laser-flow) · [Strands](https://reactbits.dev/animations/strands) · [Sticker Peel](https://reactbits.dev/animations/sticker-peel) · [Cubes](https://reactbits.dev/animations/cubes) · [Metallic Paint](https://reactbits.dev/animations/metallic-paint) · [Shape Blur](https://reactbits.dev/animations/shape-blur) · [Meta Balls](https://reactbits.dev/animations/meta-balls) · [Focus Lens](https://reactbits.dev/micro/focus-lens) · [Noise](https://reactbits.dev/animations/noise) · [Scroll Expand](https://reactbits.dev/animations/scroll-expand) · [Glare Hover](https://reactbits.dev/animations/glare-hover) · [Pixel Transition](https://reactbits.dev/animations/pixel-transition) · [Pixel Swap](https://reactbits.dev/animations/pixel-swap) · [Orbit Images](https://reactbits.dev/animations/orbit-images) · [Star Border](https://reactbits.dev/animations/star-border) (storefront only) · [Logo Loop](https://reactbits.dev/animations/logo-loop) (storefront only)

**Avoid: 3D galleries, carousels and showy cards (31)**  
[Liquid Drag](https://reactbits.dev/components/liquid-drag) · [Holo Card](https://reactbits.dev/components/holo-card) · [Circular Carousel](https://reactbits.dev/components/circular-carousel) · [Flex Carousel](https://reactbits.dev/components/flex-carousel) · [Infinite Spiral](https://reactbits.dev/components/infinite-spiral) · [Depth Carousel](https://reactbits.dev/components/depth-carousel) · [Morph Slider](https://reactbits.dev/components/morph-slider) · [Drift Wall](https://reactbits.dev/components/drift-wall) · [Accordion Gallery](https://reactbits.dev/components/accordion-gallery) · [Circular Gallery](https://reactbits.dev/components/circular-gallery) · [Reflective Card](https://reactbits.dev/components/reflective-card) · [Fluid Glass](https://reactbits.dev/components/fluid-glass) · [Tilted Card](https://reactbits.dev/components/tilted-card) · [Dome Gallery](https://reactbits.dev/components/dome-gallery) · [Chroma Grid](https://reactbits.dev/components/chroma-grid) · [Folder](https://reactbits.dev/components/folder) · [Model Viewer](https://reactbits.dev/components/model-viewer) · [Lanyard](https://reactbits.dev/components/lanyard) · [Profile Card](https://reactbits.dev/components/profile-card) · [Flying Posters](https://reactbits.dev/components/flying-posters) · [Card Swap](https://reactbits.dev/components/card-swap) · [Glass Icons](https://reactbits.dev/components/glass-icons) · [Decay Card](https://reactbits.dev/components/decay-card) · [Infinite Menu](https://reactbits.dev/components/infinite-menu) · [Bounce Cards](https://reactbits.dev/components/bounce-cards) · [Stack](https://reactbits.dev/components/stack) · [Carousel](https://reactbits.dev/components/carousel) · [Scroll Stack](https://reactbits.dev/components/scroll-stack) · [Pixel Card](https://reactbits.dev/components/pixel-card) · [Glass Surface](https://reactbits.dev/components/glass-surface) · [Specular Button](https://reactbits.dev/components/specular-button)

**Avoid: showy menus and nav bars (6)**  
[Bubble Menu](https://reactbits.dev/components/bubble-menu) · [Flowing Menu](https://reactbits.dev/components/flowing-menu) · [Gooey Nav](https://reactbits.dev/components/gooey-nav) · [Card Nav](https://reactbits.dev/components/card-nav) · [Pill Nav](https://reactbits.dev/components/pill-nav) · [Dock](https://reactbits.dev/components/dock)

**Avoid: AI-chat building blocks (11)**  
[Signal Orb](https://reactbits.dev/micro/signal-orb) · [Agent Relay](https://reactbits.dev/micro/agent-relay) · [Source Stack](https://reactbits.dev/micro/source-stack) · [Agent Gate](https://reactbits.dev/micro/agent-gate) · [Mention Deck](https://reactbits.dev/micro/mention-deck) · [Thought Line](https://reactbits.dev/micro/thought-line) · [Voice Pill](https://reactbits.dev/micro/voice-pill) · [Prompt Bar](https://reactbits.dev/micro/prompt-bar) · [Refine Frame](https://reactbits.dev/micro/refine-frame) · [Key Reveal](https://reactbits.dev/micro/key-reveal) · [Pin Cluster](https://reactbits.dev/micro/pin-cluster)

**Avoid: playful novelties (9)**  
[Fold Send](https://reactbits.dev/micro/fold-send) · [Shredder](https://reactbits.dev/micro/shredder) · [Paper Crumple](https://reactbits.dev/micro/paper-crumple) · [Tear Ticket](https://reactbits.dev/micro/tear-ticket) · [Flip Card](https://reactbits.dev/micro/flip-card) · [Folder Float](https://reactbits.dev/micro/folder-float) · [Sling Button](https://reactbits.dev/micro/sling-button) · [Pulse Heart](https://reactbits.dev/micro/pulse-heart) · [Peek Rating](https://reactbits.dev/micro/peek-rating)

**Avoid: backgrounds (67)**  
[Particle Rays](https://reactbits.dev/backgrounds/particle-rays) · [Heatwave](https://reactbits.dev/backgrounds/heatwave) · [Line Spiral](https://reactbits.dev/backgrounds/line-spiral) · [Neon Glyphs](https://reactbits.dev/backgrounds/neon-glyphs) · [Holo Mosaic](https://reactbits.dev/backgrounds/holo-mosaic) · [Gradient ASCII](https://reactbits.dev/backgrounds/gradient-ascii) · [Flux Lines](https://reactbits.dev/backgrounds/flux-lines) · [Micro Slats](https://reactbits.dev/backgrounds/micro-slats) · [Shape Waves](https://reactbits.dev/backgrounds/shape-waves) · [Aero Shards](https://reactbits.dev/backgrounds/aero-shards) · [Ghost Fibers](https://reactbits.dev/backgrounds/ghost-fibers) · [CRT Warp](https://reactbits.dev/backgrounds/crt-warp) · [Molten Metal](https://reactbits.dev/backgrounds/molten-metal) · [Gradient Waves](https://reactbits.dev/backgrounds/gradient-waves) · [Web Threads](https://reactbits.dev/backgrounds/web-threads) · [Topography](https://reactbits.dev/backgrounds/topography) · [Light Tunnel](https://reactbits.dev/backgrounds/light-tunnel) · [Sliced Waves](https://reactbits.dev/backgrounds/sliced-waves) · [Acid Squares](https://reactbits.dev/backgrounds/acid-squares) · [Scanner](https://reactbits.dev/backgrounds/scanner) · [Ferrofluid](https://reactbits.dev/backgrounds/ferrofluid) · [Lightfall](https://reactbits.dev/backgrounds/lightfall) · [Liquid Ether](https://reactbits.dev/backgrounds/liquid-ether) · [Prism](https://reactbits.dev/backgrounds/prism) · [Dark Veil](https://reactbits.dev/backgrounds/dark-veil) · [Light Pillar](https://reactbits.dev/backgrounds/light-pillar) · [Antigravity](https://reactbits.dev/backgrounds/antigravity) · [Silk](https://reactbits.dev/backgrounds/silk) · [Floating Lines](https://reactbits.dev/backgrounds/floating-lines) · [Side Rays](https://reactbits.dev/backgrounds/side-rays) · [Light Rays](https://reactbits.dev/backgrounds/light-rays) · [Pixel Blast](https://reactbits.dev/backgrounds/pixel-blast) · [Color Bends](https://reactbits.dev/backgrounds/color-bends) · [Line Waves](https://reactbits.dev/backgrounds/line-waves) · [Radar](https://reactbits.dev/backgrounds/radar) · [Soft Aurora](https://reactbits.dev/backgrounds/soft-aurora) · [Magic Rings](https://reactbits.dev/backgrounds/magic-rings) · [Aurora](https://reactbits.dev/backgrounds/aurora) · [Plasma](https://reactbits.dev/backgrounds/plasma) · [Plasma Wave](https://reactbits.dev/backgrounds/plasma-wave) · [Particles](https://reactbits.dev/backgrounds/particles) · [Gradient Blinds](https://reactbits.dev/backgrounds/gradient-blinds) · [Grainient](https://reactbits.dev/backgrounds/grainient) · [Grid Scan](https://reactbits.dev/backgrounds/grid-scan) · [Beams](https://reactbits.dev/backgrounds/beams) · [Pixel Snow](https://reactbits.dev/backgrounds/pixel-snow) · [Lightning](https://reactbits.dev/backgrounds/lightning) · [Prismatic Burst](https://reactbits.dev/backgrounds/prismatic-burst) · [Galaxy](https://reactbits.dev/backgrounds/galaxy) · [Dither](https://reactbits.dev/backgrounds/dither) · [Faulty Terminal](https://reactbits.dev/backgrounds/faulty-terminal) · [Ripple Grid](https://reactbits.dev/backgrounds/ripple-grid) · [Dot Field](https://reactbits.dev/backgrounds/dot-field) · [Dot Grid](https://reactbits.dev/backgrounds/dot-grid) · [Threads](https://reactbits.dev/backgrounds/threads) · [Hyperspeed](https://reactbits.dev/backgrounds/hyperspeed) · [Iridescence](https://reactbits.dev/backgrounds/iridescence) · [Waves](https://reactbits.dev/backgrounds/waves) · [Magnet Lines](https://reactbits.dev/backgrounds/magnet-lines) · [Grid Distortion](https://reactbits.dev/backgrounds/grid-distortion) · [Ballpit](https://reactbits.dev/backgrounds/ballpit) · [Orb](https://reactbits.dev/backgrounds/orb) · [Letter Glitch](https://reactbits.dev/backgrounds/letter-glitch) · [Grid Motion](https://reactbits.dev/backgrounds/grid-motion) · [Shape Grid](https://reactbits.dev/backgrounds/shape-grid) · [Liquid Chrome](https://reactbits.dev/backgrounds/liquid-chrome) · [Balatro](https://reactbits.dev/backgrounds/balatro)

12 + 9 + 16 + 7 + 32 + 16 + 23 + 31 + 6 + 11 + 9 + 67 = **239**.

## Licence

**Verdict: allowed, with one plain restriction.** React Bits uses **MIT + Commons Clause v1.0** ([LICENSE.md in the React Bits repository](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md), read 20 Dec 2026). The site's introduction page says the same, and so does `THIRD_PARTY_NOTICES.md`.

- **Allowed:** using, copying and changing the components **as part of an application, website or product**, including commercial and paid ones. Our staff admin and storefront qualify.
- **Not allowed:** selling, sublicensing or redistributing **the components themselves**, whether alone, in a bundle or as a ported version (the same applies to their tools and sounds).
- **Must do:** keep the copyright and permission notice. We do this in `THIRD_PARTY_NOTICES.md`; add each newly adopted component there.
- **Watch out:** the raw registry files in `docs/reference/reactbits/` are copies of the components themselves. That's fine in our private repository as build references. **If this repository is ever made public or shared outside the team, remove that folder first**, or it would count as redistribution. The adapted code shipped inside the app is fine.
- There's no warranty, as usual for MIT.

## Proposed visual direction

Keep the near-black workspace (`#0b0c0e`) with raised charcoal-navy surfaces (`#121417`, `#181b1f`). Cards are separated by 1 px hairlines at 9 % white and use a 12 px radius. Blue is the only accent: light blue for the current item and links, solid blue for the one primary action and focus rings. Light appears only as a response, never as decoration on an idle screen: a faint Spotlight Card edge under the pointer, a selection highlight that glides, a toast fuse. There are no glowing backgrounds behind data and no gradient text.

Type stays on one scale: page titles 22–27 px in the display face, body 14–16 px, KPI figures 28–34 px in tabular numerals, labels in Title Case. Spacing uses a 24 px grid gap, 16–20 px card padding and 44 px minimum targets (48 px on phones). Motion is calm and quick: 120–300 ms on the admin motion tokens, things fade in with an 8 px move, and springs appear only where the person is touching something (a switch, radio, check or scrubbed number). Reduced motion keeps every change as a short fade.

## The 12 components to use first (ranked)

| # | Component | Why first |
|---|---|---|
| 1 | [Warm Tooltip](https://reactbits.dev/micro/warm-tooltip) | The collapsed sidebar's icons only have the browser's slow `title` tooltip, which never shows on keyboard focus; this fixes findability for every page |
| 2 | [Squish Switch](https://reactbits.dev/micro/squish-switch) | One switch for every on/off in the admin (compare, website sections, product visibility, staff) |
| 3 | [Hold Button](https://reactbits.dev/micro/hold-button) | Safer cancel, delivery-failed and discard actions without another dialog |
| 4 | [Status Mark](https://reactbits.dev/micro/status-mark) | One glyph language for order, sync and save state |
| 5 | [Counter](https://reactbits.dev/components/counter) | KPI figures and badge counts that visibly change, in tabular digits |
| 6 | [Swipe Toast](https://reactbits.dev/micro/swipe-toast) | Clearer save, undo and error feedback; swipe to dismiss on phones |
| 7 | [Jelly Radio](https://reactbits.dev/micro/jelly-radio) | Payment method, reasons and roles as big, keyboard-friendly chips |
| 8 | [Spring Check](https://reactbits.dev/micro/spring-check) | Filter checkboxes and a packing checklist that reads at a glance |
| 9 | [Fuse Button](https://reactbits.dev/micro/fuse-button) | Undo for resolve, switch-off and remove-photo instead of "are you sure?" |
| 10 | [Scrub Field](https://reactbits.dev/micro/scrub-field) | Faster stock counts and quantities on phones, still typeable |
| 11 | [Spotlight Card](https://reactbits.dev/components/spotlight-card) | Calm KPI card surface; replaces Magic Bento's hover glow so there's one style |
| 12 | [Gradual Blur](https://reactbits.dev/animations/gradual-blur) | Soft scroll edges on the desktop sidebar and wide tables |

The raw registry source of all 12, plus Branched Menu and Lattice Loader (kept adaptations with no saved copy), is in `docs/reference/reactbits/` with the existing naming. The other kept adaptations were already saved and match today's source.
