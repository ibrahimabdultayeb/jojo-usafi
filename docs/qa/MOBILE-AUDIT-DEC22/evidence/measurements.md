# Measurements from the gallery captures

Generated from `gallery/manifest.json` by `tools/analyse.mjs`. All numbers are CSS pixels measured in the browser at the moment of capture (first screen = on arrival, no scrolling).

## 1. How much of the first screen is fixed bars

Bars on arrival = the announcement bar (everything above the sticky header) + the sticky header + full-width bars fixed to the bottom (bottom dock, add-to-cart bar, checkout bar). In-page sticky elements that are not bars on arrival (the Shop filter row, the pinned Shop-by-Need stage) are excluded here and listed below.

| Device | home | shop | category | product | cart | checkout |
|---|---|---|---|---|---|---|
| Small phone 320x568 | 29% (108+56px) | 29% (108+56px) | 29% (108+56px) | 30% (108+65px) | 31% (108+69px) | 31% (108+69px) |
| Android phone 360x800 | 21% (108+56px) | 20% (104+56px) | 20% (104+56px) | 21% (104+65px) | 22% (104+69px) | 22% (104+69px) |
| iPhone 390x844 | 19% (104+56px) | 19% (104+56px) | 19% (104+56px) | 20% (104+65px) | 20% (104+69px) | 20% (104+69px) |
| Large iPhone 430x932 | 17% (104+56px) | 17% (104+56px) | 17% (104+56px) | 17% (104+56px) | 19% (104+69px) | 19% (104+69px) |
| Phone, landscape 844x390 | 28% (110+0px) | 28% (110+0px) | 28% (110+0px) | 45% (110+65px) | 46% (110+69px) | 46% (110+69px) |
| iPad mini 768x1024 | 11% (110+0px) | 11% (110+0px) | 11% (110+0px) | 11% (110+0px) | 17% (110+69px) | 17% (110+69px) |
| iPad Air 820x1180 | 9% (110+0px) | 9% (110+0px) | 9% (110+0px) | 9% (110+0px) | 9% (110+0px) | 15% (110+69px) |
| iPad Pro 12.9" 1024x1366 | 8% (116+0px) | 8% (116+0px) | 8% (116+0px) | 8% (116+0px) | 8% (116+0px) | 8% (116+0px) |

Read as: share of the screen height (top bars + bottom bars in px).

Bars found per page at 390×844 (name, top, height):

- **home**: header.showroom-header.sticky @44 h60 w390; mobile-dock @788 h56 w390
- **shop**: header.showroom-header.sticky @44 h60 w390; mobile-dock @788 h56 w390; div.shop-bar.mb-8 @254 h52 w358
- **category**: header.showroom-header.sticky @44 h60 w390; mobile-dock @788 h56 w390; div.shop-bar.mb-8 @274 h52 w358
- **product**: header.showroom-header.sticky @44 h60 w390; div.fixed.inset-x-0 @779 h65 w390
- **cart**: header.showroom-header.sticky @44 h60 w390; div.fixed.inset-x-0 @775 h69 w390
- **checkout**: header.showroom-header.sticky @44 h60 w390; div.fixed.inset-x-0 @775 h69 w390

## 2. Where the first product photo starts, and how many are fully visible

| Device | Home: first product photo top | Home: photos fully visible | Shop: first photo top | Shop: fully visible | Category: fully visible |
|---|---|---|---|---|---|
| Small phone 320x568 | 3175px | 0 | 309px | 2 | 2 |
| Android phone 360x800 | 3993px | 0 | 305px | 2 | 2 |
| iPhone 390x844 | 545px | 1 | 351px | 2 | 2 |
| Large iPhone 430x932 | 567px | 1 | 351px | 4 | 2 |
| Phone, landscape 844x390 | 369px | 0 | 375px | 0 | 0 |
| iPad mini 768x1024 | 600px | 2 | 361px | 2 | 2 |
| iPad Air 820x1180 | 615px | 2 | 361px | 2 | 2 |
| iPad Pro 12.9" 1024x1366 | 275px | 2 | 567px | 8 | 8 |

Note: on Home the first "product photos" are the hero pedestal cut-outs and the On-the-stand list has no photos, so the first product *card* comes much later (see section 3).

## 3. Page length in screens (full page height ÷ screen height)

| Device | home | shop | category | product | cart | checkout | track | contact | notfound |
|---|---|---|---|---|---|---|---|---|---|
| Small phone 320x568 | 10.3 | 9.1 | 7.1 | 3.7 | 3.7 | 4.5 | 3.2 | 2.3 | 2.4 |
| Android phone 360x800 | 8.2 | 6.2 | 4.9 | 2.9 | 2.4 | 3.1 | 2.3 | 1.7 | 2.1 |
| iPhone 390x844 | 7.9 | 6.2 | 4.9 | 2.7 | 2.3 | 2.9 | 2.1 | 1.7 | 1.9 |
| Large iPhone 430x932 | 7.5 | 5.7 | 4.6 | 2.5 | 2 | 2.6 | 1.9 | 1.6 | 1.8 |
| Phone, landscape 844x390 | 9.7 | 9.1 | 7.5 | 6 | 5.6 | 6.5 | 5.2 | 4.1 | 4.5 |
| iPad mini 768x1024 | 7.1 | 7.8 | 6.1 | 2.7 | 2.1 | 2.5 | 2 | 1.8 | 1.8 |
| iPad Air 820x1180 | 6.6 | 7.1 | 5.5 | 2.3 | 1.8 | 2.2 | 1.7 | 1.7 | 1.7 |
| iPad Pro 12.9" 1024x1366 | 6 | 8.2 | 2.3 | 1.8 | 1.4 | 1.6 | 1.4 | 1.6 | 1.4 |

## 4. Type and colour census, whole page, 390×844 English

Counted over every visible element that holds its own text. Format: `font size/weight` × number of elements.

### home

- Font families: Manrope ×87, Archivo ×49, ui-monospace ×5
- 31 distinct family+size+weight combinations, 14 sizes (11px, 12px, 13px, 14px, 14.43px, 15px, 16px, 17px, 18px, 28px, 34px, 35.1px, 42.9px, 43px), 12 weights (400, 550, 600, 650, 700, 730, 740, 750, 800, 810, 820, 900)
- 33 distinct text colours; top 8: rgb(10, 27, 61) ×32, rgb(255, 255, 255) ×24, rgb(92, 110, 140) ×15, rgb(30, 95, 208) ×6, rgb(16, 54, 101) ×6, rgb(67, 112, 165) ×6, rgb(30, 58, 138) ×6, rgb(232, 238, 246) ×5

### shop

- Font families: Manrope ×176, Archivo ×50
- 17 distinct family+size+weight combinations, 8 sizes (10px, 12px, 13px, 14px, 15px, 16px, 17px, 30px), 7 weights (400, 500, 600, 650, 700, 800, 900)
- 15 distinct text colours; top 8: oklch(0.208 0.042 265.755) ×73, rgb(255, 255, 255) ×29, oklch(0.372 0.044 257.287) ×28, oklch(0.446 0.043 257.281) ×27, rgb(29, 78, 216) ×25, rgb(30, 58, 138) ×24, rgb(82, 103, 128) ×7, rgb(160, 182, 210) ×3

### category

- Font families: Manrope ×132, Archivo ×39
- 16 distinct family+size+weight combinations, 8 sizes (10px, 12px, 13px, 14px, 15px, 16px, 17px, 30px), 7 weights (400, 500, 600, 650, 700, 800, 900)
- 15 distinct text colours; top 8: oklch(0.208 0.042 265.755) ×58, oklch(0.446 0.043 257.281) ×22, oklch(0.372 0.044 257.287) ×22, rgb(29, 78, 216) ×19, rgb(30, 58, 138) ×17, rgb(255, 255, 255) ×13, rgb(82, 103, 128) ×7, rgb(160, 182, 210) ×3

### product

- Font families: Manrope ×47, Archivo ×18
- 22 distinct family+size+weight combinations, 10 sizes (12px, 13px, 14px, 15px, 16px, 17px, 18px, 20px, 24px, 30px), 6 weights (400, 500, 600, 700, 800, 900)
- 14 distinct text colours; top 8: oklch(0.208 0.042 265.755) ×19, oklch(0.446 0.043 257.281) ×13, oklch(0.372 0.044 257.287) ×7, rgb(30, 58, 138) ×4, rgb(29, 78, 216) ×4, oklch(0.129 0.042 264.695) ×3, rgb(255, 255, 255) ×3, rgb(160, 182, 210) ×3

### cart

- Font families: Manrope ×32, Archivo ×15
- 21 distinct family+size+weight combinations, 10 sizes (10px, 11px, 12px, 13px, 14px, 15px, 16px, 18px, 24px, 30px), 6 weights (400, 500, 600, 700, 800, 900)
- 11 distinct text colours; top 8: oklch(0.208 0.042 265.755) ×16, oklch(0.554 0.046 257.417) ×6, oklch(0.446 0.043 257.281) ×5, rgb(29, 78, 216) ×5, rgb(255, 255, 255) ×4, rgb(160, 182, 210) ×3, rgb(169, 201, 243) ×3, oklch(0.279 0.041 260.031) ×2

### checkout

- Font families: Manrope ×53, Archivo ×10
- 17 distinct family+size+weight combinations, 8 sizes (11px, 12px, 13px, 14px, 15px, 16px, 18px, 24px), 5 weights (400, 600, 700, 800, 900)
- 11 distinct text colours; top 8: oklch(0.208 0.042 265.755) ×23, oklch(0.446 0.043 257.281) ×21, rgb(255, 255, 255) ×4, rgb(29, 78, 216) ×3, rgb(160, 182, 210) ×3, rgb(169, 201, 243) ×3, oklch(0.372 0.044 257.287) ×2, rgb(10, 27, 61) ×1

### track

- Font families: Manrope ×28, Archivo ×13
- 15 distinct family+size+weight combinations, 7 sizes (12px, 13px, 14px, 15px, 16px, 18px, 30px), 6 weights (400, 500, 600, 700, 800, 900)
- 12 distinct text colours; top 8: oklch(0.208 0.042 265.755) ×9, oklch(0.554 0.046 257.417) ×9, oklch(0.372 0.044 257.287) ×5, oklch(0.446 0.043 257.281) ×4, rgb(160, 182, 210) ×3, rgb(169, 201, 243) ×3, rgb(29, 78, 216) ×2, rgb(255, 255, 255) ×2

### contact

- Font families: Manrope ×18, Archivo ×8
- 13 distinct family+size+weight combinations, 7 sizes (12px, 13px, 14px, 15px, 16px, 18px, 30px), 6 weights (400, 500, 600, 700, 800, 900)
- 11 distinct text colours; top 8: oklch(0.208 0.042 265.755) ×6, oklch(0.372 0.044 257.287) ×5, rgb(160, 182, 210) ×3, rgb(169, 201, 243) ×3, oklch(0.446 0.043 257.281) ×2, rgb(255, 255, 255) ×2, rgb(10, 27, 61) ×1, rgb(202, 221, 242) ×1

### notfound

- Font families: Manrope ×31, Archivo ×4
- 14 distinct family+size+weight combinations, 7 sizes (12px, 13px, 14px, 15px, 16px, 22px, 34px), 6 weights (400, 650, 700, 750, 800, 900)
- 11 distinct text colours; top 8: rgb(255, 255, 255) ×10, rgb(197, 216, 238) ×7, oklch(0.372 0.044 257.287) ×5, rgb(160, 182, 210) ×3, rgb(169, 201, 243) ×3, rgb(189, 211, 238) ×2, rgb(10, 27, 61) ×1, rgb(202, 221, 242) ×1

