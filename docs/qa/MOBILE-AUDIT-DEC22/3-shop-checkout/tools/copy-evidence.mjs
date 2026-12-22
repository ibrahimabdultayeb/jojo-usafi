// Copy the screenshots used as evidence from the scratch folder into the report folder.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const from = process.env.AUDIT_OUT ?? join(process.env.TEMP, "jojo-audit3");
const to = fileURLToPath(new URL("../", import.meta.url));
const map = [
  ["scen/wrong-phone-en-r1-b-after-place.png", "S01-a-wrong-phone-after-place-en-360.png"],
  ["scen/wrong-phone-en-r1-c-full.png", "S01-b-wrong-phone-full-page-en-360.png"],
  ["journey-en360x640-A/19-kb-phone.png", "S01-c-phone-12345-accepted-en-360.png"],
  ["scen/wrong-phone-sw-r1-b-after-place.png", "S01-d-wrong-phone-after-place-sw-390.png"],
  ["scen/back-mid-checkout-en-r1-a-step2.png", "S02-a-step2-filled-en-360.png"],
  ["scen/back-mid-checkout-en-r1-b-after-back.png", "S02-b-back-lands-on-cart-en-360.png"],
  ["scen/back-mid-checkout-en-r1-c-after-forward.png", "S02-c-details-gone-after-return-en-360.png"],
  ["scen/refresh-mid-checkout-sw-r1.png", "S02-d-refresh-details-gone-sw-390.png"],
  ["scen/refresh-confirmation-en-r2-a-received.png", "S03-a-order-received-en-360.png"],
  ["scen/refresh-confirmation-en-r2-b-after-reload.png", "S03-b-after-refresh-cart-empty-en-360.png"],
  ["journey-en360x640-A/24-checkout-2-area-menu.png", "S04-a-area-dropdown-en-360.png"],
  ["sweep-sw/320x568-area-open.png", "S04-b-area-dropdown-over-bar-sw-320.png"],
  ["speed-en-shop-filter-1350ms.png", "S05-shop-filter-on-slow-network-en-360.png"],
  ["speed-en.json", "S05-speed-numbers-en-360.json"],
  ["scen/track-en-r2-offline.png", "S06-a-track-offline-unstyled-crash-en-360.png"],
  ["scen/offline-nav-en-r1-b-tab.png", "S06-b-category-tab-offline-blank-en-360.png"],
  ["journey-en360x640-A/17-checkout-1-empty-submit.png", "S07-a-browser-bubble-empty-en-360.png"],
  ["journey-en360x640-A/21-checkout-1-wrong-submit.png", "S07-b-browser-bubble-email-en-360.png"],
  ["journey-sw390x844-B/09-checkout-1-empty-submit.png", "S07-c-english-bubble-on-sw-page-390.png"],
  ["scen/offline-place-en-r1-a-offline.png", "S08-offline-place-order-en-360.png"],
  ["look/en360-0.png", "S09-a-shop-first-screen-en-360.png"],
  ["sweep-sw/320x568-shop.png", "S09-b-shop-first-screen-sw-320.png"],
  ["journey-sw390x844-B/04-card-added-1.png", "S10-S11-uneven-cards-and-toast-sw-390.png"],
  ["look/en360-0-full.png", "S10-shop-full-page-en-360.png"],
  ["journey-en360x640-A/04-filter-sheet.png", "S12-filter-sheet-en-360.png"],
  ["look/en360-2-full.png", "S13-a-cart-two-checkout-buttons-en-360.png"],
  ["look/en360-3-full.png", "S13-b-checkout-two-continue-buttons-en-360.png"],
  ["journey-en360x640-A/order-received-full.png", "S14-a-order-received-full-en-360.png"],
  ["journey-en360x640-A/31-track-from-confirmation.png", "S14-b-track-asks-phone-again-en-360.png"],
  ["look/en360-1.png", "S15-S16-product-first-screen-en-360.png"],
  ["scen/pdp-en-r1-a-zoom.png", "S15-zoom-opens-small-en-360.png"],
  ["sweep-sw/320x568-pdp-3sizes.png", "S16-bar-total-cut-off-sw-320.png"],
  ["scen/bigcart-en-r1-a-cart.png", "S17-S24-a-big-cart-en-360.png"],
  ["sweep-en/360x560-checkout.png", "S18-checkout-short-screen-en-360x560.png"],
  ["scen/empty-en-r1-search.png", "S20-empty-search-en-360.png"],
  ["scen/report-en-r1-c-kind-open.png", "S21-a-report-dropdown-covers-fields-en-360.png"],
  ["scen/report-en-r1-d-wrong.png", "S21-b-report-error-away-from-field-en-360.png"],
  ["journey-en360x640-A/27-checkout-2-filled.png", "S22-notes-placeholder-cut-en-360.png"],
  ["look/first-visit-pdp-0.png", "S23-language-box-on-product-link-en-390.png"],
  ["journey-sw390x844-B/07-cart-drawer.png", "S24-b-drawer-plus-disabled-no-reason-sw-390.png"],
  ["scen/offline-area-en-r1-a.png", "S25-a-offline-area-bar-still-continue-en-360.png"],
  ["scen/offline-area-en-r1-b-summary.png", "S25-b-offline-area-summary-en-360.png"],
  ["scen/showmore-en-r1-c-after-back.png", "OK-showmore-back-keeps-place-en-360.png"],
  ["journey-en360x640-A/journey.json", "measurements/journey-en-360x640.json"],
  ["journey-sw390x844-B/journey.json", "measurements/journey-sw-390x844.json"],
  ["aggregate.txt", "measurements/sweep-aggregate-16-combinations.txt"],
];
mkdirSync(join(to, "measurements"), { recursive: true });
let missing = 0;
for (const [src, dst] of map) {
  const s = join(from, src);
  if (!existsSync(s)) { console.log("MISSING", src); missing++; continue; }
  copyFileSync(s, join(to, dst));
}
console.log("copied", map.length - missing, "missing", missing);
