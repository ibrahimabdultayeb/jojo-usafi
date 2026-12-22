# Mobile audit 1 of 4 · Visual design critique of the customer website

*22 December 2026 · Design Critic · audit only, nothing in `src` was changed*

## The short version

The owner is right: on a phone the website does not yet feel like a good shop. Nothing is broken in a way you would notice in a single screenshot. The pages are tidy, nothing overflows and Kiswahili fits. The problem is the overall shape. On a phone the site behaves like a desktop brand brochure that has been squeezed down, when it should feel like a shop built for the thumb.

The five things that matter most:

1. **Products arrive far too late on the home page (D1, Critical).** On an iPhone the first product card is 4.9 screens down. Before it come a hero taller than the screen, a logo strip, and a pinned "Shop by Need" section that takes 3.1 screens of scrolling.
2. **Bars eat the screen, and controls are duplicated (D2, High).** Bars take 19% of an iPhone's first screen, 29% of a small phone's and 45% of a product page in landscape. Search and cart appear twice, once in the header and once in the bottom dock.
3. **Product cards are heavy and the photos are small (D3, D4, High).** In the shop grid the product itself fills about 12% of its card. Most cards on screen carry the same loud "BEST SELLER" badge, and every pack size is a separate, near-identical card.
4. **The product page's first screen is weak (D12, High).** It has a small packshot, the same price three times, and boxes inside boxes. It also shows an internal item code to shoppers.
5. **Tablets get blown-up phone layouts (D5, High).** On an iPad mini or iPad Air the shop shows only two giant cards per screen.

Below the top five, the same pattern repeats. Five different "main button" styles, 14 font sizes and 12 weights on one page, navy blocks covering two-thirds of the home scroll, and the same eyebrow-plus-full-stop heading formula in every section add up to a site that looks busy and generic instead of confident.

Earlier rounds gave themselves scores. This report deliberately has none. Each finding instead says what was **observed** (measured or visible in a screenshot) and, separately, what is **opinion** (an art director's judgement).

## How this was done

- **Build:** a local production build of `setup/granular-workspace-2026-12-09` (commit `a57e32ce`), served on port 3401 against the local Supabase database. The live site was never opened.
- **Devices:** 320×568, 360×800, 390×844, 430×932, 844×390 (landscape), 768×1024, 820×1180 and 1024×1366, all with touch emulation and a phone or tablet browser identity. English everywhere, Kiswahili at 390 and 768.
- **Screens:** Home, Shop, a category (Laundry Care), a product (Multix Multipurpose Detergent Lemon Fresh 5LT), search open, menu open, cart drawer, Cart, Checkout, Track order, Contact and 404. That makes 120 first screens and 90 full pages, all in the [device gallery](gallery/index.html).
- **Measurements:** the browser reported bar heights, section heights, page lengths and the fonts and colours in use; these are in [evidence/measurements.md](evidence/measurements.md) and [evidence/details.json](evidence/details.json). Photo fill was measured on the pixels, as the share of each photo box that is product rather than background.
- **Motion:** still pictures cannot show motion, so the menu, cart drawer, search and the pinned "Shop by Need" section were recorded as timed filmstrips ([evidence](evidence/)).
- **Approved choices respected:** brain/DESIGN.md (storefront) and the owner's earlier website-audit requests (docs/plans/WEBSITE-AUDIT-NEW-PLAN.md). Those requests include the blue architectural hero, the logo loop, Title Case labels, the full-screen Shop-by-Need showcase, the Curated Shelf with its scrollbar and the up-right arrows in the menu. Where one of these works against phones, it is flagged for the owner (see *Decisions only the owner can make*) rather than overruled.
- **Test data to ignore:** the top banner sometimes reads "PROOF DRAFT — Free delivery mxtrh21l" and Contact says "Contact details coming soon". Both come from the local test database. The banner rotates between messages, so it differs between screenshots.

## What already works

These are observed strengths. Keep them while changing the rest.

- **The hero image is strong.** The blue architectural set with real product cut-outs on pedestals looks premium at every width, and best on tablets (see the iPad Pro frame in D5).
- **The Shop-by-Need slides have the best product photography on the site:** big, bold packshots on colour (D3, right-hand image). The problem is how they are delivered on phones (D1), not how they look.
- **The 404 page's category tiles,** coloured cards with a product cut-out each, are the most shop-like navigation on the site (D13). This is the visual language Home and the menu are missing.
- **The overlays move well.** Menu, cart drawer and search all rise as sheets and settle in about 0.25 to 0.4 seconds, consistently ([filmstrips](evidence/motion-menu-390.jpg)).
- **Nothing overflows sideways, no page errors appeared, and every scroll-revealed section was really there** across all 120 captures.
- **Kiswahili fits.** Longer labels ("Endelea Kwa Usafirishaji", "Aina Zote Za Bidhaa") wrap or fit without breaking layouts.
- **Checkout is a single clear column** with large fields and a persistent total, which is the right structure. Its problems are styling, not structure (D11).

## Findings

Severity: **Critical** = this alone makes the site feel unfit for phones. **High** = a shopper notices it on most visits. **Medium** = it weakens quality and consistency. **Low** = polish.
Sizes are written as width×height in CSS pixels. "Screens" means multiples of the device's screen height.

### A. Structure and first impression

#### D1 · Home makes phone shoppers scroll about five screens before the first product card — Critical

- **Screen:** Home · **Sizes:** every phone and tablet; worst on 320×568 and 360×800
- **Observed:**
  - No phone shows a single product card on its first screen (320, 360, 390, 430 and landscape).
  - On 390×844 the page is 7.9 screens long. The hero (with its On-the-stand list) is 984px, which is 1.2 screens and taller than the phone. Then come the brand logos, then "Shop by Need", which is pinned and takes **2,641px = 3.1 screens of scrolling for 5 slides**.
  - The first product card, in the Curated Shelf, starts at **4,106px, which is 4.9 screens down**. On 320×568 it is 5.1 screens down; on the iPad mini, 4.2.
  - After the shelf come the Surfex video, the five ordering steps, a closing banner and the footer.
- **Screenshot:** ![Home map at 390](evidence/crops/D01-home-map-390.jpg) ![First screens](evidence/crops/D01-first-screens.jpg)
- **Opinion:** this is a brand presentation laid out for a laptop, not a phone shop. Strong mobile shops put something shoppable (category pictures, a row of products, a search field) within the first screen and a half, and tell the brand story further down. Here the most shoppable things (the shelf, the shop) are behind the longest, least skippable section.
- **Direction:** rethink the phone home page rather than tweak it:
  1. A compact hero (at most about two-thirds of the screen: two-line headline, one button, category chips).
  2. **Category tiles with packshots** (the 404 page already has them, see D13).
  3. A product shelf with bigger cards (D3).
  4. Shop by Need as a **horizontal swipe carousel with the same slides but no pinning** on phones. That costs about 1 screen instead of 3.1. The owner asked for the full-screen switching showcase, so keep it as it is on large screens.
  5. Surfex and "How ordering works" after the products, shorter.
  6. One closing call to action.

  This is a structural change, not a styling one.

### B. Bars, navigation and chrome

#### D2 · Bars take a fifth to a third of the screen, and the same controls appear two or three times — High

- **Screen:** every page · **Sizes:** all phones; worst at 320×568 and in landscape (see D18)
- **Observed:**
  - **Bars on arrival:** announcement 44px plus header 60px at the top, and the 56px bottom dock. That is 160px, **19% of a 390×844 screen**. At 320×568 the announcement wraps to two lines, making **29%**. Product, cart and checkout pages swap the dock for a 65–69px bottom bar, keeping the share at 20%.
  - **While browsing the shop** (scrolled, dock back in view): header 60 + filter bar 52 + dock 56 = 168px, which leaves room for **one complete product card**.
  - **The phone header holds five controls in four different styles:** logo, EN/SW switch (grey pill), search (grey circle), bag (filled navy circle) and menu (light-blue circle).
  - **The bottom dock repeats search and cart.** The menu repeats search, cart ("Cart (0)") and the EN/SW switch again. Cart is in three places, search in three, language in two.
  - On the home page's first screen the navy trust strip ("Pay On Delivery | Genuine Products | Delivered In Dar") is half hidden behind the dock.
- **Screenshot:** ![Bars at 390](evidence/crops/D02-bars-390.jpg) ![Browsing, 320 and landscape](evidence/crops/D02-browsing.jpg)
- **Opinion:** the site has two navigation systems layered on top of each other, a desktop header and an app dock, and both are always on. The result is crowded and noisy at the edges of the screen, exactly where the eye goes first. Shoppers on a phone should get at least 85% of the screen for products while browsing.
- **Direction:** choose **one** system for phones:
  - Keep the dock (it suits the thumb) and slim the header to logo + search field.
  - Move language into the menu only (it is already there).
  - Drop the duplicate search and cart circles when the dock is shown.
  - Let the header and filter bar hide on scroll down and return on scroll up.
  - Keep the announcement to one line at every width.

### C. Products and photography

#### D3 · Product cards are heavy and the products in them are small — High

- **Screen:** Shop, category, home shelf, "Goes well with", search results · **Sizes:** all; worst at 320
- **Observed:**
  - At 390 a shop card is 173×351px. Its white photo box is 171×180. The packshot inside fills about **60% of the box's height and 39% of its width**, which makes the product about **12% of the card's area** (8% at 320, 16% on tablets; measured on the pixels with the badge hidden).
  - The rest of the card is, in order: a gradient "BEST SELLER" badge with a white ring and blue glow, a divider line, a blue uppercase brand with an outlined size tag, a bold product name of up to three lines, the price, and a 44px solid black "+" circle.
  - The Shop-by-Need slides on the same site show the same packs large and confident (right-hand image).
- **Screenshot:** ![Card vs showcase](evidence/crops/D03-card.jpg)
- **Opinion:** in a grid the photo *is* the shop window. Here the packs read as small icons, and the black buttons and bold three-line names carry more visual weight than the products. Repeated 24 times, it looks like a spreadsheet of cards rather than a shelf of products.
- **Direction:** a new phone card:
  - Packshots scaled to about 85–90% of the photo height (trim padding in the images or scale them in the frame).
  - A slightly taller photo area.
  - One quiet line for brand and size, the name at 15px semibold clamped to two lines, and the price bold.
  - A lighter add button (brand-tinted or outlined, keeping the 44px touch area). No divider. One soft shadow.
  - Aim for about 2.5 rows visible on a 390 screen instead of today's 2.

#### D4 · The shop grid repeats itself: each pack size is its own card, and most cards shout "BEST SELLER" — High

- **Screen:** Shop, category · **Sizes:** all
- **Observed:**
  - The catalogue has **95 cards but only 48 products**. 46 products come in two or more sizes, and each size is a separate card, so neighbouring cards are often identical apart from "5LT" and "750ML" (Lemon Fresh, Orange Fresh, Blue Fresh, White Breeze, Bubblegum and others).
  - **19 of the first 24 cards** a shopper sees carry the BEST SELLER badge, because best sellers are sorted first.
  - The grid stops at 24 with "Show More Products (71 Left)".
- **Screenshot:** ![Repetition](evidence/crops/D04-repetition.jpg)
- **Opinion:** shoppers scan twice as many cards to see the range, and a badge on four out of five cards stops meaning anything while adding the loudest colour on the page.
- **Direction:**
  - **One card per product**, with "2 sizes · from TSh 11,400" or size chips. The product page already has a size chooser. This halves the grid.
  - Show a badge on at most about one card in six, as a small flat tag, or move best sellers into their own row.
  - This needs the owner's agreement and a data/grouping decision (see the owner decisions section).

#### D5 · Tablets get phone layouts blown up — High

- **Screen:** Shop, category, product, home, menu · **Sizes:** 768×1024, 820×1180 (shop, product, menu); 1024×1366 (home)
- **Observed:**
  - **Shop on the iPad mini and iPad Air is still 2 columns**, with cards 356×557 and 382×584px, so **2 products** are on the first screen. At 1024 it jumps to 4 columns with 8 products. That is a big jump between two tablets.
  - **The product page at 820** puts a short photo frame on the left. Below it is an empty half-column, while the title runs three lines at headline size on the right. The thumbnails sit far below the photo.
  - **On the iPad Pro**, the home first screen ends in roughly 530px of almost empty navy: the top of the pinned Shop-by-Need stage, with only its small label and the top of a bottle showing.
  - **The tablet menu** is a side panel whose lower half is empty.
- **Screenshot:** ![Tablets](evidence/crops/D05-tablets.jpg)
- **Opinion:** tablets are treated as big phones. The result is giant cards, oversized type and white voids rather than a layout designed for the space. The 1024 home hero shows how good the site can look on a tablet when the layout fits the screen.
- **Direction:**
  - Use 3 columns for the grid between about 600 and 1023px wide.
  - Product page: keep the photo column sticky with its thumbnails directly under it, and cap the title size.
  - Start the pinned stage with its content visible.
  - Make the menu compact, or fill it with picture tiles (D13).

### D. Type, colour and consistency

#### D6 · Too many type sizes and weights; prices styled four ways; a third typeface — Medium

- **Screen:** all · **Sizes:** all
- **Observed (font census at 390, whole page):**
  - **Home uses 3 font families:** Manrope (text), Archivo (headings) and a monospace for "STEP 01".
  - **It uses 14 sizes:** 11, 12, 13, 14, 14.43, 15, 16, 17, 18, 28, 34, 35.1, 42.9 and 43px.
  - **It uses 12 weights:** 400, 550, 600, 650, 700, 730, 740, 750, 800, 810, 820 and 900. Shop uses 8 sizes and 7 weights; the product page 10 and 6.
  - **The price is styled at least four ways:** a small grey "TSh" and a bold number on cards; a tiny black "TSh" with a huge number on the product page; all-black Archivo in the cart; another treatment on the home shelf.
  - **Small uppercase letter-spaced labels appear in several blues and greys:** "CHOOSE A SIZE", "SHOP BY CATEGORY", "ON THE STAND" and the section labels.
- **Screenshot:** ![Type](evidence/crops/D06-type.jpg)
- **Opinion:** weights such as 730, 740, 810 and 820 cannot be told apart by eye. They are a sign of one-off tuning rather than a system. With so many bold styles, nothing stands out, and the whole site reads "heavy".
- **Direction:**
  - A phone type scale of about 6 sizes (for example 12, 14, 16, 20, 26 and 34) and 3 weights (400, 600 and 800).
  - Archivo for display headings only, and no monospace.
  - **One price style**, used everywhere a price appears.

#### D7 · Title Case on every label and button, and headings that end with a full stop — Low (owner decision)

- **Screen:** all · **Sizes:** all
- **Observed:**
  - Long labels are capitalised word by word: "Delivery Fee At Checkout", "Report A Problem With Your Order", "Email Address Optional", "Continue To Delivery".
  - Home headings end with a full stop: "A Curated Shelf.", "See Surfex In Action.", "One Order. Whole House Sorted."
  - **Title Case was the owner's own request** (website audit item 6, 19 Dec).
- **Screenshot:** ![Title Case](evidence/crops/D07-title-case.jpg)
- **Opinion:** on a small screen, capitalising every word slows reading and makes buttons feel shouty. Most leading mobile shops use sentence case for buttons and form labels. The owner asked for Title Case, so this is his call, not a defect.
- **Direction:** if the owner agrees, use sentence case for buttons, form labels and helper text, and keep Title Case for short navigation items and page titles. Drop the full stops from headings.

#### D8 · The "main button" changes colour, shape and size on almost every page — Medium

- **Screen:** all · **Sizes:** all (measured at 390)
- **Observed (from computed styles):**
  - **Home "Shop All Products":** navy gradient, 13px corners, 48px tall, Manrope 750 at 14px.
  - **Product "Add To Cart":** near-black pill, 56px, Archivo 700 at 16px.
  - **Cart page "Checkout":** bright blue pill. **Cart drawer "Checkout":** navy-gradient pill, 44px.
  - **Checkout "Continue To Delivery":** bright blue pill, 48px. **Track "Track Order":** navy-gradient pill, 56px.
  - **Contact "Track Your Order":** near-black, 16px corners. **404 "Back To The Shop":** navy gradient, 10px corners, 54px.
  - **Menu "Shop All":** mid-blue, square-ish. **Grey "Out Of Stock"** pill inside cards.
  - In total: **4 colours, 4 corner shapes, 4 heights and 2 fonts** for what should be one button.
- **Screenshot:** ![Buttons](evidence/crops/D08-buttons.jpg)
- **Opinion:** shoppers learn "the main action looks like this" within a page or two. Here it changes even inside the buying flow (black Add, blue or gradient Checkout, blue Continue), which makes the site feel assembled rather than designed.
- **Direction:** one primary button (one solid brand colour, no gradient, one shape, about 52px tall), one secondary (outlined) and one tertiary (text link). Card "+" buttons use the primary colour family.

#### D9 · Dark navy blocks cover about two-thirds of the home scroll; too many text colours — Medium

- **Screen:** Home (and footer everywhere) · **Sizes:** all
- **Observed:**
  - At 390 the home backgrounds run: pale-blue hero, white logo strip, **navy Shop by Need (3.1 screens)**, light shelf, **navy Surfex (0.8)**, pale steps, **navy closing banner (0.7)** and **navy footer (0.6)**. Navy covers **5.2 of the 7.9 screens**.
  - The home page uses **33 different text colours**; Shop uses 15.
- **Screenshot:** ![Colour](evidence/crops/D09-colour.jpg)
- **Opinion:** the packs themselves (yellow Multix, orange Chap Chap, pink Bubbles, green Softi) are the brand's best colour, and the navy competes with them. Three stacked dark blocks near the end feel heavy and corporate rather than fresh and clean, which matters for a cleaning brand.
- **Direction:** light backgrounds by default, with at most one dark band (the footer). Let the product colours carry the page. Use about four text-colour tokens: ink, muted, brand and inverse.

#### D10 · Page tops are tall and generic, and title alignment flips between pages — Medium

- **Screen:** Shop, category, Cart, Checkout, Track, Contact · **Sizes:** all phones
- **Observed:**
  - **Every page opens the same way:** a breadcrumb ("Home › Shop"), a big title and a subtitle.
  - **On Shop, the first product photo starts 351px down**, 42% of a 390 screen.
  - **Alignment flips:** Track and Contact centre their titles; Shop, Cart and Checkout align left.
  - **Cart crowds its title:** an underlined "Continue Shopping" link sits beside it.
- **Screenshot:** ![Page tops](evidence/crops/D10-page-tops.jpg)
- **Opinion:** on a phone with a bottom dock, a breadcrumb on a top-level page says nothing new, and the tall title block pushes content down. The alignment changes make the pages feel unrelated.
- **Direction:** a compact, left-aligned page header (a title of about 22–24px, with the product count inline and the subtitle optional). Keep breadcrumbs only where they help (product pages already have a back link). Use one alignment everywhere.

#### D11 · Boxes inside boxes: a desktop page squeezed into a phone — Medium

- **Screen:** Checkout, Contact, product page · **Sizes:** all phones
- **Observed:**
  - **Checkout:** the form sits in a bordered card inside the page, under a numbered heading ("1 Your Details") that repeats the step bar right above it. The fields end up 316px wide on a 390px screen.
  - **Contact:** five stacked boxes in five styles (grey filled, black button, white outlined, grey filled, white outlined) with uneven gaps (about 18px, then 34px).
  - **Product page:** a tinted "Price & Size" card, an outlined "Delivery & Payment" card and an outlined "Product Details" card, each with its own padding.
- **Screenshot:** ![Boxes](evidence/crops/D11-boxes.jpg)
- **Opinion:** cards make sense on wide screens where they group things side by side. On a phone the screen is already the card, and boxes inside it just cost width and add outlines.
- **Direction:** full-width sections separated by space and hairlines. Keep one card style for things that are actually items (products, cart lines).

### E. Page by page

#### D12 · The product page's first screen sells weakly: small photo, price three times, boxed details — High

- **Screen:** Product · **Sizes:** all phones; 320 and landscape worst
- **Observed:**
  - **The photo is small inside its frame.** At 390 the frame is 358×270 and the packshot fills about 31% of its width and 67% of its height.
  - **The price appears three times on the first screen:** the large price, inside the selected size option, and in the sticky bottom bar. Around the photo sit a "BEST SELLER" pill, a "Genuine stock" line and a "Price & Size" card label.
  - **At 320 the photo gets smaller, not bigger.** The layout switches to photo-left, text-right and the photo shrinks to 115px wide.
  - **Shoppers see an internal code.** Further down, "Product Details" shows **Item Code EP01-A02**, an internal stock code.
  - **No description or benefits text appears** in this local data (the local catalogue has none, so the live page may have more).
- **Screenshot:** ![Product page](evidence/crops/D12-product.jpg)
- **Opinion:** the product page should be the most visual page on a phone; today it is the most boxed. Repeating the price makes the screen busier without informing anyone.
- **Direction:**
  - A large photo area (about half the screen height) that you can swipe between photos and sizes.
  - Then brand, name and price shown **once**, then size chips, then one add action. The in-page button becomes the sticky bar only after it scrolls out of view.
  - Details as plain expandable rows. Hide the item code, or move it into small print.
  - At 320, keep the photo on top.

#### D13 · The menu reads like a settings panel and is half empty — Medium

- **Screen:** Menu open · **Sizes:** all; tablets show it as a side panel
- **Observed:**
  - At 390 the menu shows four equal outlined buttons (Track Order, Cart (0), Contact and Shop All, with only Shop All filled), then a tinted "Shop by category" box with six text links.
  - Below that is one line of delivery text and then **about 45% of the screen empty** above the EN/SW switch. There are no pictures.
  - The 404 page, by contrast, has colourful category tiles with a product cut-out each.
- **Screenshot:** ![Menu vs 404 tiles](evidence/crops/D13-menu.jpg)
- **Opinion:** after the home page, the menu is the surface shoppers use most to find things. It should look like the shop, not like account settings.
- **Direction:**
  - Categories first, as picture tiles (reuse the 404 tile design, 2 columns), with search at the top.
  - Then a plain list for Track order, Contact and language.
  - Drop "Cart (0)", which already appears in the header and dock.
  - Keep the up-right arrows and their animation if the owner still wants them (he asked for them).

#### D14 · The search sheet is plain and mostly empty — Low

- **Screen:** Search open · **Sizes:** all
- **Observed:**
  - On open: the input and a close button.
  - "Popular Searches" as four outlined pills containing long product names of varying widths.
  - "Shop By Category" as tinted pills in a different style.
  - At 390 the bottom ~40% is empty, and there are no images or prices.
- **Screenshot:** ![Search](evidence/crops/D14-search.jpg)
- **Opinion:** this is a tidy but missed chance. Search on a phone is where intent is highest.
- **Direction:** popular products as compact rows with thumbnail and price, categories as small picture tiles, and recent searches once there are any.

#### D15 · Cart drawer and cart page carry small bits of clutter — Low

- **Screen:** Cart drawer, Cart · **Sizes:** all phones
- **Observed:**
  - **Two remove controls per line:** a trash icon inside the quantity stepper when the quantity is 1, and a separate × circle.
  - **The cart counts units, not lines:** "Your Cart (6)" for 3 products.
  - **Heavy line cards:** each line on the cart page is a card with a border, shadow and large radius.
  - **The title is crowded:** "Continue Shopping" is an underlined link beside it.
- **Screenshot:** ![Cart](evidence/crops/D15-cart.jpg)
- **Opinion:** individually small; together they make the cart feel busier than the decision it supports.
- **Direction:** one remove control, lighter rows separated by hairlines, an agreed wording for the count, and "Continue shopping" as a quiet text link under the list.

### F. Motion and decoration

#### D16 · Motion is mostly good; the pinned section and the button sparkle are the exceptions — Low

- **Screen:** Home, overlays · **Sizes:** all
- **Observed:**
  - **Overlays are consistent and brisk.** Menu, cart drawer and search all rise as sheets and settle in about 0.25–0.4 seconds.
  - **The pinned section scroll-locks phones.** Shop by Need holds the screen for 3.1 screens of scrolling at 390 (see D1).
  - **The main home button carries a moving "star border" sparkle.** In any still frame it shows as a small white notch on the button's top edge, at 390 and at 320.
  - **Sections fade and slide in** by 22px as they enter.
- **Screenshot:** ![Sparkle](evidence/crops/D16-sparkle.jpg) ![Shop by Need while scrolling](evidence/motion-shop-by-need-390.jpg)
- **Opinion:** the overlay motion explains what is happening and should stay. The pinned section is the one heavy motion choice: on a phone, a section that will not let go of your scroll for three screens feels like being held. The sparkle looks like a rendering glitch, not a highlight.
- **Direction:** on phones, swipe instead of pin (D1). Remove the sparkle, or keep it only on devices with a mouse.

#### D17 · The same template formula in every section makes the site feel generic — Medium

- **Screen:** Home mostly; badges and cards everywhere · **Sizes:** all
- **Observed:**
  - **Every home section uses the same opening:** a short coloured line, a letter-spaced uppercase label, then a big Archivo heading ending in a full stop ("A Curated Shelf.", "See Surfex In Action.", "From Your Cart To Your Doorstep.", "One Order. Whole House Sorted.").
  - **Numbered counters** ("01 / 05", "STEP 01").
  - **Gradient buttons with a glow.**
  - **Cards with a three-layer shadow.**
  - **The badge** has a gradient, a white ring and a blue halo.
- **Screenshot:** ![Template formula](evidence/crops/D17-template.jpg)
- **Opinion:** this is the vocabulary of off-the-shelf landing-page templates, and it is a big part of why the site feels "generic" rather than like Jojo Usafi. Shops that feel premium on a phone are quieter and let product photography carry the colour.
- **Direction:** keep the eyebrow-line device for one section at most. Use flat buttons, one soft shadow, and badges as small flat tags.

### G. Landscape

#### D18 · On a phone turned sideways, bars take up to 46% of the screen and the hero photo stops short — Medium

- **Screen:** all, notably Product, Cart, Checkout and Home · **Sizes:** 844×390
- **Observed:**
  - **The top takes 28% even before any bottom bar.** The announcement and header are 110px.
  - **Product, cart and checkout reach 45–46%** once their bottom bars are added.
  - **No product is visible on the first screen** of Home or Shop.
  - **The hero photo ends about 80px before the right edge**, leaving a pale strip. DESIGN.md asks for the hero crop to be checked at each width.
- **Screenshot:** ![Landscape](evidence/crops/D18-landscape.jpg) ![Landscape bars](evidence/crops/D02-browsing.jpg)
- **Direction:**
  - When the screen is shorter than about 500px, hide the announcement and let the header hide on scroll.
  - Keep bottom bars to 56px or less.
  - Make the hero image fill the full width.

### H. Words

#### D19 · The same messages repeat down the home page — Low

- **Screen:** Home, footer, menu, drawer · **Sizes:** all
- **Observed:**
  - **"Dar es Salaam" appears 5 times** in the home page text at 390, and "Shop All Products" twice.
  - **"On the stand" repeats the hero.** It lists the three hero products again as text with prices, right under the hero photo.
  - **The delivery line appears three times.** The closing banner repeats the hero's "Laundry, kitchen, washroom and personal care … delivered across selected Dar es Salaam areas", and the footer repeats it a third time.
  - **"Delivery across selected Dar es Salaam areas" also appears** in the announcement, the menu and the drawer.
- **Screenshot:** ![Repeats](evidence/crops/D19-repeats.jpg)
- **Opinion:** repetition is part of why the page feels long. Each repeat costs a scroll and says nothing new.
- **Direction:** state the delivery area once near the top (the announcement or the trust strip). Drop the On-the-stand list on phones, since the hero's product buttons can carry the price. Shorten the closing banner.

## The 10 changes that would most transform it

Ordered by impact. Size of work: **S** = a day or two, **M** = about a week, **L** = more than a week including design and review.

| # | Change | Why | Pages affected | Fixes | Size |
|---|---|---|---|---|---|
| 1 | **Rebuild the phone home page around shopping.** Compact hero → picture category tiles → product shelf → Shop by Need as a swipe carousel (no pin on phones) → story sections shorter and lower → one closing call to action. | Today the first product card is 4.9 screens down; this brings shoppable content into the first 1–1.5 screens and cuts the page by about 3 screens. | Home | D1, D9, D16, D19 | L |
| 2 | **One slim navigation system for phones.** Dock plus a header with logo and search; language only in the menu; no duplicate search or cart; header and filter bar hide on scroll down; one-line announcement. | Cuts bars from 19–29% of a phone screen (up to 46% in landscape) to roughly 7–13% while browsing, and removes three-way duplication. | All | D2, D18 | M |
| 3 | **A new product card.** Packshots filling about 85–90% of the photo height, a lighter info block, two-line names, one price style, and a quieter add button. | Products go from about 12% of the card to roughly a quarter or a third; the grid looks like a shelf, not a form. | Shop, category, home shelf, "Goes well with", search | D3, D6 | M |
| 4 | **One card per product, not per pack size; ration the badges.** | The grid drops from 95 to 48 cards, and the badge regains meaning. | Shop, category, search | D4 | M–L (needs a grouping decision and data check) |
| 5 | **A proper product page first screen.** Big swipeable photo, name and price once, size chips, one add action, details as plain rows, no internal codes. | The page that decides the sale becomes the most visual one. | Product | D12 | M |
| 6 | **One button and colour system.** One primary, one secondary and one tertiary button; no gradients or glows; light backgrounds with one dark band; four text-colour tokens. | Ends the five-styles problem and the heavy navy, and makes the buying flow feel like one product. | All | D8, D9, D17 | S–M |
| 7 | **A tight type scale.** About 6 sizes, 3 weights and one price component; Archivo only for display; no monospace. | Calmer, more confident pages where the right thing stands out. | All | D6 | M |
| 8 | **Real tablet layouts.** 3 columns from about 600px, a product page with a sticky photo column and capped title, the pinned stage starting with content, and a compact menu. | iPads stop looking like stretched phones. | Shop, category, product, home, menu | D5 | M |
| 9 | **Flatten the secondary pages.** Compact left-aligned page headers, no breadcrumbs on top-level phone pages, no cards inside cards on Checkout and Contact, lighter cart rows with one remove control. | Every page gains a screen's worth of calm, and the pages look related. | Shop, Cart, Checkout, Track, Contact | D10, D11, D15 | M |
| 10 | **Make the menu and search look like the shop.** Picture tiles for categories (reuse the 404 tiles), product rows with thumbnails and prices in search, no empty halves. | These are the two most-used ways to find things, and they are currently the plainest screens. | Menu, search | D13, D14 | S–M |

Changes 1, 2 and 3 together would do most of the work. Doing them as one coordinated redesign (one design pass across Home, cards and navigation, then build) will look far better than three separate patches.

## Decisions only the owner can make

Some of the findings touch choices the owner made earlier. They are listed here so nobody reverses them without asking.

1. **Title Case everywhere** (website audit item 6). Keep it, or switch buttons, form labels and helper text to sentence case? See D7.
2. **Full-screen Shop by Need** (owner request R2-B). Keep it as it is on large screens, but use a swipe carousel without pinning on phones? See D1 and D16.
3. **One card per product instead of one per pack size.** This changes how the catalogue is presented, and possibly how "best seller" and stock work per size. See D4.
4. **Which colour is "the" main button colour:** Jojo navy, Jojo blue or near-black? See D8.
5. **Where the language switch lives on phones:** menu only, or header too? See D2.
6. **Whether the home page keeps the Surfex video and "How ordering works"** on phones, and where. See D1.

Not affected: the blue architectural hero, the logo loop, the cart drawer behaviour, the Curated Shelf scrollbar and the up-right menu arrows. All of these are approved in brain/DESIGN.md or the owner's audit and are kept by every suggestion above.

## Evidence index

- **Device gallery:** [gallery/index.html](gallery/index.html) has 120 first screens and 90 full pages. Open the file in a browser; it works offline. Choose by screen or by device.
- **Cropped evidence:** [evidence/crops/](evidence/crops/), one or more images per finding (D01–D19).
- **Motion filmstrips (390×844):** [menu](evidence/motion-menu-390.jpg), [cart drawer](evidence/motion-drawer-390.jpg), [search](evidence/motion-search-390.jpg), [Shop by Need while scrolling](evidence/motion-shop-by-need-390.jpg).
- **Mid-scroll state:** [shop while browsing](evidence/state-shop-browsing-390.jpg).
- **Numbers:**
  - [evidence/measurements.md](evidence/measurements.md): bars, page lengths, fonts and colours.
  - [evidence/details.json](evidence/details.json): home sections, card anatomy and photo fill, button styles.
  - [gallery/manifest.json](gallery/manifest.json): per-capture metrics.
- **Tools (re-runnable against any local build on port 3401):** in `tools/`:
  - `capture-gallery.mjs`: the gallery.
  - `measure.mjs`: detail measurements.
  - `analyse.mjs`: tables.
  - `filmstrip.mjs`: motion.
  - `state-shots.mjs`: mid-scroll state.
  - `make-evidence.mjs`: crops.
  - `check-gallery.mjs`: gallery sanity check.
  - `crop.mjs`: single crops.

The tools that open the website refuse to run against anything but `localhost`.
