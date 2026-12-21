/**
 * Automated browsers are never shoppers (analytics plan S0a, DQ1).
 *
 * The tracker checks `navigator.webdriver`, which Playwright, Puppeteer and
 * Selenium set. The events route also drops requests whose User-Agent names an
 * obvious headless browser or crawler. That header is read to decide and is
 * never stored or forwarded.
 */

export function isAutomatedBrowser(nav: { webdriver?: boolean } | null | undefined): boolean {
  return nav?.webdriver === true;
}

// Obvious names only. No bare "bot": a real phone such as a Cubot must still count.
const AUTOMATED_AGENT = /HeadlessChrome|PhantomJS|Chrome-Lighthouse|\b(?:Googlebot|bingbot|AdsBot-Google)\b/i;

export function isAutomatedAgent(userAgent: string | null | undefined): boolean {
  return !!userAgent && AUTOMATED_AGENT.test(userAgent);
}
