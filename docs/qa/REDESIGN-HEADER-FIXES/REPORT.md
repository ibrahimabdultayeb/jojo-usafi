# Header search · 23 December 2026

The active Shop query now comes from the URL. Closing a search drops the draft. Back restores the query that produced the results.

![Before and after at 360px, 768px and 844×390](header-comparison.png)

| Journey finding | Recheck and change |
|---|---|
| Cut names | All four Chap Chap names already fit on the merged branch. Prices and quantity bars stayed aligned. Kept QuickProduct unchanged. [320px before](before-results-320-en.png) · [after](after-results-320-en.png) · [390px Kiswahili](after-results-390-sw.png) |
| Tablet touch targets | The receipt header still had a 42px field and 36px clear button. The field now gives 44px of touch height and Clear gets 44×44px. Laptop dimensions stay the same. [Receipt before](before-receipt-768-en.png) · [after](after-receipt-768-en.png) |
| Old search on later pages | Reproduced after adding from search, closing it and continuing to Cart and Checkout. The receipt also showed the old text. The closed header now shows a query only on matching Shop results. |
| English placeholder | At 360px, about 134px of text had 119px of space. Tighter padding and 14px text keep both translations intact. The final dots are in the original wording. [320px](after-home-320-en.png) · [360px](after-home-360-en.png) |
| Home at 1024px | The wordmark grew about 8px when Archivo loaded. Reserving its width reduced the search form’s movement from 4.03px to 0.09px. Chromium recorded no further shift attributed to the search form. The separate logo strip still shifted by about 0.026. [Before](before-home-1024-en.png) · [after](after-home-1024-en.png) |

## Local verification

On setup `4d8f0266` with fixes through `036b2682`, [the browser check](check.mjs) passed all 36 combinations of Chromium and WebKit, English and Kiswahili, and 320, 360, 390, 430, 768, 820, 844×390, 1024 and 1440px. It checked names, tap areas, opening and clearing search, menu, scroll lock and Back. Initial HTML and sampled frames showed the right query without a flash or hydration error. The prompt also fit at every integer width from 320 through 430px.

Typecheck, ESLint on `src`, 2,560 translation keys, 1,939 Vitest tests and the production build passed. The browsers used local Supabase and a tab-only receipt fixture. No orders were placed. WebKit’s local harness allows loopback HTTP. Port 3405 was stopped and 3000 was untouched.
