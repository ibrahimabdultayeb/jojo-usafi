# Category tiles in the Shop By Need look (REDESIGN-TILES)

*23 December 2026 · Design Critic · local production build only (no live site, push or deploy).*

## What the owner asked
"Please update the category background pattern images, they look so much better on [the website], brighter and illustrations are perfect." He sent four screenshots of the live desktop Shop By Need slides (`docs/design/mobile-redesign/review/owner-patterns/`). The approved mockup's tiles, with dark blue and green gradients and a faint cropped pattern, were too dull.

## What was built
**`src/components/ui/CategoryTile.tsx` and its CSS module.** Each tile is a small Shop By Need slide:
- **Background:** the slide's blue gradient, from `--sea` to `--light`. It is shifted slightly so more of a small tile shows the bright blue.
- **Glow:** the category's accent glow. It is the slide's accent halo laid over a light-blue halo, so orange and pink don't turn brown over the blue.
- **Drawing:** the category's NeedMotif drawing, cropped to one clear motif:

  | Category | Drawing | Accent |
  |---|---|---|
  | Laundry | Waves | Cyan |
  | Kitchen | Citrus wheel | Orange |
  | Washroom | Tiles with a sparkle | Yellow |
  | Housekeeping | Orbit lines with stars | Lilac |
  | Personal Care | Bubbles | Pink |
  | Vehicle Care | A tyre with tread, a five-slot rim and glints | Mint (new) |

- **Name and arrow:** the name is white Archivo 800, with a soft dark shadow behind the name only, so the tile stays bright. ArrowSwap sits top-left in the accent colour, clear of the name and the drawing.
- **Rules kept:** every tile is Jojo blue with its own accent. No green tiles, no product photos. The whole tile is one link.

**Colours live in one place: `src/components/home/need-themes.css`.** The desktop slides (`need-carousel.css`) now read the same variables. Their values did not change, and a test and a live check both confirm it.

**Vehicle Care drawing.** It was added to `NeedMotif` (theme `vehicle`), in the same linework as the others. Its mint `#8ef3c5` fills the one hue the family lacked, beside cyan, orange, yellow, lilac and pink. NeedMotif gained two optional props (`viewBox`, `className`); the desktop slides pass neither, so their markup is unchanged.

**Used now on the storefront 404 page, and on the error page that shares it** (`RecoverySurface`). The same five paths and labels as before, without the photos. The tiles are 5 across on desktop, 3 on tablets, and 2 on phones with the last one full width. The old tile styles and an over-broad `.recovery svg` sizing rule were removed; that rule would have shrunk the drawings.

**The mockup's tiles now match** (`docs/design/mobile-redesign/`), so it stays the reference.

## How it compares with the owner's screenshots
![Owner's slides beside the tiles](final/compare-owner_round-final.jpg)

`final/compare-owner_round-final.jpg` sets each of the owner's four slides beside its regular tile (390 phone) and compact tile (276 px panel), plus Laundry and Vehicle Care, which have no screenshot.

What carries over:
- **Background:** the same blue, dark on the copy side and bright behind the picture.
- **Glow:** the same accent glow behind the drawing.
- **Drawings:** the same drawings, clear at tile size.
- **Lettering:** white Archivo 800.

What is different, on purpose:
- No product photos (owner rule).
- The drawing is the picture, so it is cropped and brighter than the slides' .32-strength pattern behind a product.
- The arrow sits where the slide's heading line sits (top-left).

Final screens, all with the production CSS: `final/<size>_<lang>_404-tiles.jpg` (the real 404 tiles) and `final/<size>_<lang>_gallery.jpg`. The galleries show all six themes in the Home grid (2 per row on phones, 3 on tablets, 6 wide) and in menu panels (compact, at the real drawer width and the narrowest 276 px). Sizes are 320×568, 390×844, 820×1180, 1180×820 and 1440×900, each in English and Kiswahili.

## Refinement rounds
Each round was photographed beside the owner's screenshots and measured (`round-N/compare-owner_round-N.jpg`, `round-N/measure_round-N.json`).

| Round | What I saw | What changed next |
|---|---|---|
| 1 | Clearly the slides' family, but long names ran over the drawings: 1.6–4.2:1 behind the worst names. Warm glows looked brown, and on small tiles the drawing filled the whole tile. (This round's 404 figures were not valid: the tool had not yet hidden the text before sampling.) | Moved the drawing up and right, faded it towards the name, and added a dark band at the bottom. |
| 2 | The glow showed a hard vertical edge, and the drawings looked sunk. Some samples caught the site's first-visit language pop-up; the tool was fixed to visit as a returning shopper. | Whole, smaller drawings, an uncut glow, a dark band behind the name, taller compact tiles. |
| 3 | Every name 11.9:1 or better, but the tiles were mostly navy: darker and duller than the slides, the opposite of the request. | Brighter gradient, round 1's large drawings and a stronger glow, and a soft shadow behind the name only instead of the band. |
| 4 | Bright and close to the slides, every name 6.2:1 or better, but the shadow showed as a dark rectangle on light tiles. | A softer, wider, pill-shaped shadow. |
| 5 | Right look. "Housekeeping" pressed into the padding of the narrowest (276 px) menu tile. | Compact padding 10 px, tighter tracking. |
| 6 | "Housekeeping" pressed into the padding on 138 px Home tiles (320 phone). | Names step down to 14 px on tiles under 150 px wide (a container query). |
| final | Names on tablets and up switched from 18 px to the 20 px shop-token size (no one-off values). | Re-measured: 0 flags. |

## Checks
All run locally: `. ./scripts/dev/Use-LocalSupabase.ps1`, then `npm run build`, then `next start -p 3401`. The server was stopped at the end. No live site, push or deploy.

**The tile tool, final round** (`tools/tiles.mjs`, `final/measure_round-final.json`) measured 230 tiles: the real 404 tiles plus galleries of all six themes, regular and compact, at 320, 390, 820, 1180 and 1440, in English and Kiswahili.

| Check | Result |
|---|---|
| White name against the **brightest pixel** behind any of its letters (text hidden while sampling, so only the background counts) | Lowest **4.79:1** (a washroom tile at 1180, where a yellow line passes behind the name's shadow); median 9.6:1. All at least 4.5:1. |
| Arrow (accent) against the brightest pixel behind it | Lowest **5.29:1** (all at least 3:1) |
| Name clipped or out of the tile's padding | None |
| Arrow touching the name | Never; the closest gap is 23 px |
| Page errors, and the 404 status on the not-found page | None; 404 |
| Desktop Shop By Need slides (1440): the colours each slide computes | **Unchanged.** All five match their values before the move (`final/desktop-shop-by-need-1440.jpg`) |

**Project checks**

| Check | Result |
|---|---|
| `npm run typecheck` | Clean |
| `npm run lint` | 0 errors. The 17 warnings are all in files outside this task; the changed files lint clean. |
| `npm run i18n:check` | Passed (2529 keys, en and sw in sync). No new wording. |
| `npm test` | **166 files, 1818 tests passed**, including the new `src/components/ui/CategoryTile.test.ts` and the updated recovery block in `src/components/home/cutout-files.test.ts` |
| `npm run build` | Passed |
| Mockup | `tools/check.mjs` on Home, Menu and Search at five sizes, EN and SW: 0 to look at. `tools/check-viewer.mjs` 28/28. The arrow motion check 9/9. |

What `CategoryTile.test.ts` pins:
- The slug-to-theme map, including Kitchen and unknown slugs.
- `categoryTileLinks`: order, Kitchen by its need filter, Kiswahili labels and hrefs.
- The markup: one link, the cropped drawing, the arrow, the name, no `<img>`; `onNavigate` reaches the link.
- Every theme's crop and drawing, including Vehicle Care's tyre and tread.
- Colours: `need-themes.css` holds all 24 values, and the desktop's 20 values are pinned to what they were. The slides' theme colours are all `var(--need-…)`, and the tile CSS copies no theme hex value.

## For the workers placing the tile
```tsx
import { CategoryTile, categoryTileLinks } from "@/components/ui/CategoryTile";

const tiles = categoryTileLinks(categoriesWithProducts, locale, kitchenAvailable, path("/shop"), content.categoryOrder);
tiles.map(t => <CategoryTile key={t.category} category={t.category} label={t.label} href={t.href}
  size="compact" onNavigate={onClose} />);
```
- **`category`**: the slug, or `"kitchen"` for the Kitchen collection. It picks the theme.
- **`size`**:
  - `"compact"`: menu and search, 2 per row, fine down to a 276 px panel.
  - `"regular"` (default): Home (2 / 3 / 6 per row) and the recovery pages.
- **`onNavigate`**: Next's Link `onNavigate`. It runs on an in-page navigation, so the menu can close. It is not called for a new-tab click.
- **Grid:** the tile fills its grid cell; the parent sets the columns and gap.
- **Height:** `--category-tile-height` on a parent changes the minimum height if a screen needs it. The defaults are 132 px regular on phones, 148 px from 600 px up, and 96 px compact.
- **Categories:** pass only categories that have products (the menu and Home already drop an empty Vehicle Care). A category added later gets Housekeeping's look until it has a theme.
- **Recovery pages:** the tile is provider-free, so they can use it when the root layout has failed.

## Not done here / open points
- **Placement:** the menu, search and Home tiles are for the other workers, as agreed. Only the 404 and error pages use the tile now.
- **Vehicle Care on the 404 page:** it has no tile there, because the 404 keeps its five fixed Shop By Need paths and has no catalogue to check for products. Say if it should be added.
- **Possibly dead code:** `tileSizes` in `src/components/home/cutout-files.ts` and its sizing tests are no longer used by any page, now that the recovery tiles have no photos. They belong to the image-sizing work; the owner of that code can remove them. Nothing else changed there.
- **Small cut-out images:** the small product cut-outs made for the old 404 tiles (`public/showroom/cutouts/*` sizes used only by them) may now be unused.
- **The narrowest contrast margin** is a yellow (Washroom) line behind the name's shadow on a 1180 tablet: 4.79:1 on a worst-pixel measure. It passes; a stronger shadow would add margin at some cost to brightness.
- **Not checked:** a real phone, screen readers beyond the link's text name, and Safari (`color-mix`, container queries and `filter: blur` are supported in current Safari).
