# Independent customer mobile audit · 80397ba

## Verdict and coverage

Mobile measurements in progress. The keyboard simulation exposed clipping on small phones.

## Scores by device group

## Deductions and evidence

## Laptop pixel comparison

**PASS · 15 of 15 viewport pairs were identical.** Each entry counts pixels with any changed RGBA channel, with zero tolerance. These are English, reduced-motion top-of-page spot checks. They do not establish equality below the fold.

| Page | 1280 × 800 | 1440 × 900 | 1920 × 1080 |
|---|---:|---:|---:|
| Home | 0 | 0 | 0 |
| Shop | 0 | 0 | 0 |
| Multix Lemon Fresh 5LT | 0 | 0 | 0 |
| Cart | 0 | 0 | 0 |
| Checkout | 0 | 0 | 0 |

I built `2abeebc` in `tmp/base` and `80397ba` in the audit worktree with `npm run build`. I served each in sequence on 127.0.0.1 port 3002 against the same local Docker catalogue. Playwright waited for fonts and visible images, disabled screenshot animations and captured PNGs. Both carts contained one EP01-A02 added through the product page. The baseline worktree was removed after capture.
