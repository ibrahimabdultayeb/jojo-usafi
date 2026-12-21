import { formatTsh } from "@/lib/admin/format";
import { isRate, type Metric } from "@/lib/admin/goals-model";
import { getDictionary, localeTag, type Locale } from "@/lib/i18n";

export function monthLabel(day: string, locale: Locale) {
  return new Intl.DateTimeFormat(localeTag[locale], { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(day));
}

export function goalValue(metric: Metric, value: number, locale: Locale) {
  if (metric === "productSales") return formatTsh(value);
  const formatted = new Intl.NumberFormat(localeTag[locale], { maximumFractionDigits: 2 });
  if (isRate(metric)) return (value > 0 && value < 1 ? "<0.01" : formatted.format(value / 100)) + "%";
  if (metric === "timeToConfirm") {
    const minutes = value > 0 && value < 1 ? "<1" : formatted.format(value);
    return minutes + " " + getDictionary(locale).adminOverview.pipeline.minutes;
  }
  return formatted.format(value);
}
