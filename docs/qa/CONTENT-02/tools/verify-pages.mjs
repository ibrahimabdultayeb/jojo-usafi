/**
 * CONTENT-02 runtime check — READ ONLY (HTTP GET against the local dev server).
 *
 *   node docs/qa/CONTENT-02/tools/verify-pages.mjs [baseUrl]
 *
 * Default base http://localhost:3007. Prints, per page: status, how many badge
 * labels appear in each language, and whether Kitchen is advertised.
 * Writes nothing; touches no database directly (the pages read the public
 * catalogue exactly as a shopper's visit does).
 */

const base = process.argv[2] ?? "http://localhost:3007";

const pages = [
  "/",
  "/sw",
  "/shop",
  "/sw/shop",
  "/shop?need=kitchen",
  "/sw/shop?need=kitchen",
  "/product/multix-multipurpose-detergent-lemon-fresh-5lt",
  "/sw/product/multix-multipurpose-detergent-lemon-fresh-5lt",
];

const LABELS = ["Best Seller", "Featured", "Inayouzwa zaidi", "Imechaguliwa"];

const count = (html, text) => html.split(`>${text}<`).length - 1;

let failures = 0;
for (const page of pages) {
  const response = await fetch(base + page, { method: "GET" });
  const html = await response.text();
  const labels = LABELS.map((label) => `${label}=${count(html, label)}`).join(" ");
  const footerKitchen = /<footer[\s\S]*?\?need=kitchen[\s\S]*?<\/footer>/.test(html);
  const kitchenTile = html.includes("showroom-need-kitchen");
  const shelfSection = html.includes('id="featured-products"');
  console.log(
    `${response.status} ${page}\n    badges: ${labels}\n    kitchen: footerLink=${footerKitchen} homeTile=${kitchenTile}  featuredShelf=${shelfSection}`,
  );

  const sw = page.startsWith("/sw");
  if (response.status !== 200) failures += 1;
  if (sw && (count(html, "Best Seller") > 0 || count(html, "Featured") > 0)) {
    console.log("    !! English badge label on a Kiswahili page");
    failures += 1;
  }
  if (!sw && (count(html, "Inayouzwa zaidi") > 0 || count(html, "Imechaguliwa") > 0)) {
    console.log("    !! Kiswahili badge label on an English page");
    failures += 1;
  }
}

console.log(failures ? `\n${failures} problem(s)` : "\nno problems");
process.exit(failures ? 1 : 0);
