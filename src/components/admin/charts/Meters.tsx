import type { Ranking } from "@/lib/admin/dashboard";
import { fill, getDictionary, type Locale } from "@/lib/i18n";
import { Rail } from "./Rail";
import { pipelineShare, sellerShare, stockShare, type SellerShare, type StockCover } from "./meterScale";

export type PipelineMeterProps = {
  stage: "new" | "confirmed" | "preparing" | "dispatched" | "completed" | "failed" | "cancelled";
  count: number;
  /** Sum of the corresponding group only (current queue or period outcomes). */
  total: number;
  locale: Locale;
};

const percent = new Intl.NumberFormat("en-TZ", { style: "percent", maximumFractionDigits: 2 });

export function PipelineMeter({ stage, count, total, locale }: PipelineMeterProps) {
  const t = getDictionary(locale).adminOverview;
  const share = pipelineShare(count, total);
  const tone = stage === "completed" ? "positive" : stage === "failed" ? "negative" : stage === "cancelled" ? "muted" : "accent";
  return <Rail label={t.pipeline[stage]} share={share} tone={tone}
    text={share === null ? t.charts.noShare : percent.format(share)}/>;
}

export type SellerMeterProps = {
  seller: SellerShare;
  ranking: Ranking;
  /** Only true with confirmation across ALL results, including unlisted SKUs. */
  profitSharesSafe?: boolean;
  locale: Locale;
};

export function SellerMeter({ seller, ranking, profitSharesSafe, locale }: SellerMeterProps) {
  const share = sellerShare(seller, ranking, profitSharesSafe);
  if (share === null) return null;
  return <Rail label={getDictionary(locale).adminOverview.sellers.share} share={share} text={percent.format(share)}/>;
}

export type StockMeterProps = { stock: StockCover; locale: Locale };

export function StockMeter({ stock, locale }: StockMeterProps) {
  const t = getDictionary(locale).adminOverview;
  const share = stockShare(stock);
  const out = stock.available <= 0;
  const text = share === null ? t.charts.noCover : out ? t.operations.out :
    fill(stock.days_of_cover === 1 ? t.charts.oneDay : t.charts.days, { count: stock.days_of_cover! });
  return <Rail label={t.sellers.cover} share={share} text={text} tone={out ? "negative" : "warning"} divided/>;
}
