# UI-16 — branded 404 and error recovery
Verified 10 December 2026; base dbebb94; application checkpoints 58c4ef6, af57d6f, b719597, 0291053.
Before **2/10**: unmatched EN/SW, nested and bare product URLs showed the default Next 404; product fallback was a plain one-link panel.
After **8/10**: approved navy/blue theme, Archivo/Manrope, real product cutouts, five compact need tiles, shop/home/contact routes, real header/footer.
[Next.js routing reference](https://nextjs.org/docs/app/api-reference/file-conventions/not-found): global-not-found supports multiple roots but is experimental and bypasses layouts.
Chosen: locale catch-alls outside browse loading boundaries; preserve SEO-03 and existing layouts without experimental configuration.
Localized metadata plus a browser-title safeguard address Next 15 boundary metadata behaviour; no product JSON-LD on missing pages.

| URL | Final HTTP |
| --- | --- |
| /this-does-not-exist | 404 |
| /sw/haipo | 404 |
| /a/b/c | 404 |
| /product/ | 404 after slash normalization |
| /product/no-such-thing | 404 |
| /sw/product/no-such-thing | 404 |
| / | 200 |
| /sw | 200 |
| /shop | 200 |
| /product/multix-multipurpose-detergent-lemon-fresh-5lt | 200 |

Evidence: [status.json](status.json), [before.json](before.json), [browser.json](browser.json), [error.json](error.json); fresh production HTTP/browser checks, not authenticated E2E.
404s have noindex and localized titles in initial HTML and browser; no Product JSON-LD. Existing staging noindex on valid pages is preserved.
EN/SW: 320, 390, 430, 768, 1024, 1440, 1920, 3440 px; no horizontal overflow; one h1 followed by h2; visible focus and reduced-motion checks pass.
Axe WCAG A/AA: zero violations in the recovery section, EN/SW at 390; shared header/footer excluded from this final scoped axe result.
Keyboard: shop → home → contact → five categories; Tab order, visible focus and Enter-to-shop pass in both languages.
JPGs, all <150 KB: [EN 390](en-390.jpg), [EN 1440](en-1440.jpg), [SW 390](sw-390.jpg), [SW 1440](sw-1440.jpg), [error](error-1440.jpg).
Error screenshot: actual EN error boundary induced by a temporary client-render failure; reset recovered and technical sentinel stayed hidden.
Temporary app route removed before final rebuild; source retained only as [error-harness.tsx](error-harness.tsx). No fixture data enters the database.
Storefront/global recovery share RecoverySurface; admin retains AdminState/navy styling. Inventory/products/media CatalogueRecovery already matched and was retained.
Changed app files: EN/SW not-found.tsx and [...missing]/page.tsx; admin not-found.tsx and [...missing]/page.tsx; global-error.tsx.
Shared: src/views/NotFoundView.tsx; src/components/ui/{RecoverySurface,RecoveryTitle,PageRecovery}.tsx and recovery.css; EN/SW dictionaries.
Checks/config: src/lib/seo/route-loading.test.ts; eslint.config.mjs (standalone fixture link rule only); SEO-03/check.mjs (optional base URL); this folder.
No loading.tsx or loader components changed.

| Gate | Result |
| --- | --- |
| npm run build; Next production server on 3016 | PASS, final application 0291053 |
| npm run lint; npx tsc --noEmit -p . | PASS |
| npx vitest run; npm run i18n:check | PASS: 646 tests / 380 keys |
| node docs/qa/UI-16/check.mjs; status.mjs | PASS, final production build |
| SEO03_BASE=http://localhost:3016 node docs/qa/SEO-03/check.mjs | PASS: 12 requests, browser and Googlebot product cases |
| git diff --check | PASS |

Limitations: native review required for new SW notFound/recovery strings; global root-failure and authenticated admin recovery were source-reviewed, not browser-induced.
No database writes or deployments. Server stopped; port 3016 confirmed free. Next: lead reviews/integrates and obtains native SW review; no release approval implied.
