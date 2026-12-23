import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "../..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const css = read("src/views/support-pages.css").replace(/\/\*[\s\S]*?\*\//g, "");

describe("support-pages.css (Track Order and Contact, mobile redesign)", () => {
  it("every rule is scoped below 1024 px, so laptops keep today's layout", () => {
    const text = css.trim();
    expect(text.startsWith("@media (max-width: 1023.98px) {")).toBe(true);
    // The first top-level block must close at the very end: nothing sits outside it.
    let depth = 0;
    const closes: number[] = [];
    for (let i = 0; i < text.length; i++) {
      if (text[i] === "{") depth++;
      if (text[i] === "}" && --depth === 0) closes.push(i);
    }
    expect(closes).toEqual([text.length - 1]);
  });

  it("uses only the redesign's type scale (tokens) and weights 400 / 600 / 800", () => {
    const fonts = [...css.matchAll(/(?:^|[\s;{])font:\s*([^;}]+)[;}]/g)].map(m => m[1].trim());
    expect(fonts.length).toBeGreaterThan(20);
    for (const value of fonts) {
      expect(value, value).toMatch(/^(400|600|800) var\(--shop-text-(tag|small|body|section|title)\)\/[\d.]+ (Manrope|Archivo)/);
      if (value.includes("Archivo")) expect(value, value).toMatch(/^800 /);
    }
    for (const m of css.matchAll(/font-size:\s*([^;}]+)/g)) expect(m[1].trim()).toMatch(/^var\(--shop-text-/);
    for (const m of css.matchAll(/font-weight:\s*([^;}]+)/g)) expect(["400", "600", "800"]).toContain(m[1].trim());
  });

  it("buttons use the shared token values (one style, as .shop-btn)", () => {
    const tokens = read("src/app/shop-tokens.css");
    expect(tokens).toContain("min-height: 50px;");
    expect(css).toMatch(/\.sp-page \.sp-btn \{[^}]*min-height: 50px;[^}]*border-radius: 999px;[^}]*background: var\(--shop-blue\)/);
  });
});

describe("folds open from #report / #returns / #delivery-areas every time", () => {
  const fold = read("src/components/ui/MobileDisclosure.tsx");
  it("listens to the address, back/forward AND taps on same-page links (no hashchange when the hash is unchanged)", () => {
    expect(fold).toContain('window.addEventListener("hashchange", fromAddress)');
    expect(fold).toContain('window.addEventListener("popstate", fromAddress)');
    expect(fold).toContain('document.addEventListener("click", onClick)');
    expect(fold).toMatch(/url\.pathname !== window\.location\.pathname/);
  });
  it("then opens, scrolls the fold into view and moves focus to it", () => {
    expect(fold).toContain("setOpen(true)");
    expect(fold).toContain("root.current?.scrollIntoView");
    expect(fold).toContain("button.current?.focus({ preventScroll: true })");
  });
  it("the report form shows errors under each field without the browser's own bubbles", () => {
    const report = read("src/components/checkout/ReportIssue.tsx");
    expect(report).toContain("noValidate");
    expect(report).toContain("issueFieldErrors(");
    expect(report).toContain("focusField(first)");
    expect(report).not.toMatch(/copy\[state\]\s*:\s*null\s*}\s*<\/div>/); // the old single shared line is gone
  });
});

describe("Track Order wiring (redesign below 1024 px)", () => {
  const view = read("src/views/TrackOrderView.tsx");

  it("has no breadcrumb on phones and tablets, and a left-aligned page title", () => {
    expect(view).toMatch(/<div className="max-lg:hidden">\s*<Breadcrumbs/);
    expect(view).toContain('className="sp-head text-center"');
    expect(css).toMatch(/\.sp-head \{ text-align: left; \}/);
  });

  it("draws the timeline from the order's real state only, and prints no times", () => {
    expect(view).toContain("trackStages(order.state)");
    expect(view).not.toMatch(/placed_at|confirmed_at|dispatched_at|completed_at|cancelled_at|toLocale(Date|Time)?String/);
  });

  it("keeps the guarded lookup, the saved lookup, the offline Try Again and the phone privacy wiring", () => {
    expect(view).toContain("useActionState(lookUpOrder, emptyTrackState)");
    expect(view).toContain("trackFromTab(window.sessionStorage, query)");
    expect(view).toContain("state.error === t.track.unavailable");
    expect(view).toContain("formRef.current?.requestSubmit()");
    expect(view).toContain('name="phone"');
    expect(view).toContain("window.sessionStorage.setItem(LAST_ORDER_KEY");
  });

  it("empty or bad fields: our messages under each field (page language), focus on the first, no browser pop-up", () => {
    expect(view).toContain("noValidate");
    expect(view).toContain("onSubmit={check}");
    expect(view).toContain("trackFieldErrors({ orderNumber, phone })");
    expect(view).toContain("event.preventDefault(); // React then does not run the form's action");
    expect(view).toContain('focusField(first === "orderNumber" ? "order-number" : "phone")');
    expect(view).toContain("t.issue.orderRequired");
    expect(view).toContain("t.issue.phoneRequired");
    // The server's "not a Tanzanian number" lands under the phone field, not in the form-level box.
    expect(view).toContain("!checking && state.error && !phoneInvalid");
    expect(view).toContain('else if (state.error === invalidPhoneText) focusField("phone")');
  });

  it("short phones: tighter 12 px spacing so both fields and the button clear the bottom bar", () => {
    expect(css).toMatch(/@media \(max-height: 700px\) \{\s*\.sp-page \{ padding-top: 12px; \}\s*\.sp-form \{ gap: 12px; margin-top: 12px; \}/);
  });

  it("folds What The Stages Mean away on phones", () => {
    expect(view).toMatch(/<MobileDisclosure title=\{t\.track\.stagesTitle\}/);
  });
});
