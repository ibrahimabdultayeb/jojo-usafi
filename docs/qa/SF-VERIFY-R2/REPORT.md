# SF-VERIFY-R2

**15 PASS · 2 FAIL · Hold release.** The desktop Surfex stage pins during scrolling. Reduced-motion size changes can show a white frame. No application changes.

## Combined production build

Merged `setup/granular-workspace-2026-12-09` into the assigned branch with `git merge --no-edit setup/granular-workspace-2026-12-09`. Tested **65fba84db729858a8d9afcbd3e707bf95caa3c8c** on 19 December 2026. Fresh `npm run build` completed. Next production server on 127.0.0.1 port 3002, Docker Supabase on loopback port 54321. Used local status for configuration. No database reset, checkout, hosted project, deployment or push.

Playwright Chromium ran English and Kiswahili, normal and reduced motion, at 390×844, 768×1024, 1440×900 and 1920×1080. Touch enabled at the two smaller sizes. Counts give each round-2 request one verdict, plus 12 numbered regressions and one browser health check. A failed subcheck fails the row.

## Owner requests and audit checks

| Owner's words or audit item | What I tested | Evidence | PASS/FAIL | Notes |
|---|---|---|---|---|
| R2-A “revert these sections to what it was before, the curated shelf, just update it so that it has a nice proper scroll bar.” | Compared FeaturedShelf, SurfexStory and CSS with cd16185. Scrolled both sections. Exercised horizontal wheel, Shift-wheel, arrow, track click, drag and touch. Checked thumb geometry and fit. | [Desktop](en1440n-trace.json) pin, shelf, fit · [phone](en390n-trace.json) · [bar](en390nshelf.jpg) | **FAIL** | At 1440 and 1920 in both languages with normal motion, the Surfex stage stayed at y=78 through 230 px of scrolling. At 1440, scrollY went 4496 → 4726. The reference has this same sticky video rule. The explicit no-pinning requirement takes precedence. No expand control. Shelf flowed normally. Rounded 99 px track and blue pill tracked within 1 px. One-card fit hid the bar. |
| R2-B “what if it was full screen and the text would sit on the left with the mockups on the right and it switches. use a better colour scheme please that matches the theme.” | Activated hero category link, checked real header, all five steps, transitions, next arrow, third bar and release. Checked text contrast against gradient endpoints. | [Desktop](en1920nneed.jpg) · [phone](sw390nneed.jpg) · [tablet](en768nneed.jpg) · need and fade | PASS | Real header heights 60/66/78/78 px. Panel heights 784/958/822/1002 px. Stacked at 390 and 768. Desktop copy left. Section released after step five. Reduced motion used static positioning and controls. Navy, blue and teal. Light secondary text on the brightest endpoint measured 5.37 to 1 or higher. |
| R2-C “please remove the why jojo section, we dont need it.” | Read rendered section order and headings. Rendered WebsiteSettings with fixture content and checked switch bindings. | [SW](sw390n-trace.json) home · [EN](en1440n-trace.json) home · WebsiteSettings.test.ts | PASS | Hero → Brands → Shop By Need → Featured → Surfex → How Ordering Works → Closing. No Why Jojo switch. All 8 focused Vitest tests passed. Admin sign-in protected the live screen. Component render only. |
| R2-D “the transition where the button change widths, please ensure that it is extremely smooth and even when i switch between variants … smooth, if the picture needs to load, ensure there is a loader in the center and instead of snapping me back to the top, simply slide me up smoothly.” | Sampled Add To Cart, wide stepper with View Cart and trash at animation frames. Switched Multix Orange Fresh 750ML to 5LT from below via both links. Held target photo until 950 ms after activation. Checked Back and Forward URLs. | [Before](before.jpg) → [blank](blank.jpg) → [after](after.jpg) · [reduced](en390r-trace.json) · [normal](en390n-trace.json) | **FAIL** | All 16 reduced-motion switches sampled one frame with no loader and only a zero-opacity image. Two of three additional 390 px recordings captured a white frame. Normal motion retained the photo, cross-faded and glided upward. Loader centre error was 0 px. History URLs restored. All 32 cart transitions were monotonic, with 40–41 samples each, no wrapping or movement below. Reduced motion switched immediately as expected. |
| 1 · Animate product-page dropdowns | Opened and closed details, sampled height and opacity. | open, close | PASS | 132 px at 390 and 68 px at desktop down to 0 with fade. Reduced motion immediate. |
| 2 · Type quantity, minus left and plus right | Entered 99, 0, 3 and 1. Checked controls and trash. | qty, pointer | PASS | Local product clamped to 20, 1, 3, 1. |
| 3 · Keep glow, no lift | Measured card transforms and shadows on shelf, shop and related cards. | glow · [desktop](en1440ncards.json) · [phone](sw390rcards.json) | PASS | Shelf hover showed a 20 px blue glow. No card transform. Shop and related shadows changed on hover-capable desktop. |
| 4 · Less space between brand and name | Measured row bottom to heading top. | layout | PASS | 2 px. |
| 5 · Image bottom aligns with Delivery & Payment | Compared frame and delivery bottoms in two-column layout. | [1920](sw1920n-trace.json) layout | PASS | 0 px desktop difference. Smaller widths stack. |
| 17 · Return to shop scroll position | Opened the 11th product title and used Back. | shop | PASS | 0 px error in 16 runs. |
| 20 · Loader inside clicked category | Delayed shop result and selected Kitchen or Jikoni. | loader, visible | PASS | One indicator inside the button. RubberSegment also paints the label inside its clipped overlay. Filter reached need=kitchen. |
| 22 · New Multix can | Checked hero asset URL, dimensions and baseline diff. | home · public/showroom/multix-5l.webp | PASS | Replacement WebP loaded at natural width 737 px. |
| 23 · Circular buttons grow to “View Product” | Hovered Multix on desktop and tapped its cue on touch. | cue, tap | PASS | 36 px circle expanded to show View Product or Tazama Bidhaa. Touch opened Lemon Fresh 5LT. |
| 28 · Remove “Three moments from an order” | Read ordering text and headings. | home | PASS | Removed in both languages. |
| 29 · Painted track appears at 0%, section fully visible at 100% | Placed painted line top then section bottom within 1 px of viewport bottom. | progress | PASS | 0.0000 → 1.0000 in all eight normal runs. Reduced motion disables the scroll effect. |
| 30 · Remove “No account or card details needed…” | Checked ordering copy in both languages. | home | PASS | Removed. |
| No horizontal overflow or console errors | Sampled document width and monitored console and page errors. | overflow, errors | PASS | No positive width excess or errors in the recorded flows. |

## Evidence and limitations

Each `*-trace.json` names the language, width and motion setting (n normal, r reduced). Measurements use CSS pixels and milliseconds. The shelf samples give scroll offset, visible width, content width, track width, thumb width, thumb offset, hidden state and styles. The fit trial temporarily removed all but one card in the browser. Horizontal wheel input represents trackpad scrolling. Touch used Chromium emulation.

The pin samples give scrollY, section top and stage top. The need samples include the active label, header, panel, text and picture rectangles, positioning and image width. Contrast uses the declared solid text colours and gradient endpoints for settled slides.

Cart frames give time, stepper width, action width, delivery document position, action scroll height, client height and offset width. Pointer samples repeat the interaction with browser clicks. Size frames under info and thumbs give time, scrollY, loader centre offset or null, then photo opacities. A value of -1 indicates an unloaded image. The three paint files count pixels darker than 210 inside the frame with a 35 px inset. The [first recording](test0390rpaint.json) went from 11,751 to 0 to 28,915 such pixels.

The admin check used `node_modules/.bin/vitest.cmd run src/components/admin/website/WebsiteSettings.test.ts` with mocked navigation, controls and actions. No authenticated admin session was used. The product regression sample covers one variant pair. No physical-device or cross-browser claims.

Before release, resolve the desktop pinning requirement and eliminate the reduced-motion white frame. Repeat the two failing checks on the combined build.
