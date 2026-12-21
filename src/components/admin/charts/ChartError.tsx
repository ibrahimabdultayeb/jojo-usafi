import { getDictionary, type Locale } from "@/lib/i18n";

export function ChartError({ locale, retryHref, comparison }: {
  locale: Locale; retryHref?: string; comparison?: boolean;
}) {
  const t = getDictionary(locale).adminOverview;
  return <p role="status" style={{ color: "var(--muted)" }}>
    {comparison ? t.trend.unavailable : t.trendError}
    {retryHref && <> <a style={{ color: "var(--accent)", textDecoration: "underline" }} href={retryHref}>{t.retry}</a></>}
  </p>;
}
