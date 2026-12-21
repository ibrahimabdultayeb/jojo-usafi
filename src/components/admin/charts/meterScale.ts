import type { DashboardSeller, Ranking } from "@/lib/admin/dashboard";

export const coverDays = 7;

export function pipelineShare(count: number, total: number) {
  return Number.isInteger(count) && Number.isInteger(total) && total > 0 && count >= 0 && count <= total
    ? count / total : null;
}

export type SellerShare = Pick<DashboardSeller, "share_pct" | Ranking>;

export function sellerShare(seller: SellerShare, ranking: Ranking, profitSharesSafe = false) {
  // A limited ranking cannot prove that other products have no losses.
  if (ranking === "profit" && !profitSharesSafe) return null;
  const value = seller[ranking], pct = seller.share_pct;
  if (value == null || !Number.isFinite(value) || value < 0 || pct == null || !Number.isFinite(pct)
    || pct < 0 || pct > 100 || (value === 0 && pct !== 0)) return null;
  return pct / 100;
}

export type StockCover = Pick<DashboardSeller, "days_of_cover" | "available">;

export function stockShare({ available, days_of_cover: days }: StockCover) {
  if (!Number.isFinite(available)) return null;
  if (available <= 0) return 0;
  return days != null && Number.isFinite(days) && days >= 0 ? Math.min(1, days / coverDays) : null;
}
