/**
 * Tagged links (analytics plan F6, slice S0c): `?src=wa-status` on a shared link.
 *
 * The label always comes from this fixed list, never from what the link says, so no
 * free text is ever stored. Anything else becomes "other". The same list is written
 * out in the S0c migration (the `web_events.campaign` check and the ingestion
 * function); campaign.test.ts fails if the two ever drift apart.
 */
export const CAMPAIGNS = [
  "wa-status", "wa-broadcast", "wa-chat", "wa-order",
  "instagram-bio", "instagram-post", "tiktok", "facebook",
  "flyer-qr", "bag-qr", "other",
] as const;

export type Campaign = (typeof CAMPAIGNS)[number];

const known: ReadonlySet<string> = new Set(CAMPAIGNS);

export function isCampaign(value: unknown): value is Campaign {
  return typeof value === "string" && known.has(value);
}

/**
 * The stored label for a link value. Blank means "not a tagged link" (null).
 * Case, spaces and underscores are forgiven ("WA_Status" is wa-status); any other
 * value becomes "other".
 */
export function campaignLabel(value: string | null | undefined): Campaign | null {
  const tidy = (value ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-");
  if (!tidy) return null;
  return isCampaign(tidy) ? tidy : "other";
}

/** First-touch campaign of a landing URL: `src` first, then a `utm_source`. */
export function campaignFor(url: URL): Campaign | null {
  return campaignLabel(url.searchParams.get("src")) ?? campaignLabel(url.searchParams.get("utm_source"));
}
