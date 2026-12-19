export const platforms = ["Instagram", "Facebook", "TikTok"] as const;
export type Platform = typeof platforms[number];
export type SocialLinks = Partial<Record<Platform, string | null>>;

export function validSocial(platform: Platform, value: string) {
  const host = platform.toLowerCase() + ".com";
  if (value.length > 500 || !/^https:\/\/[a-z.]+(?:\/\S*)?$/i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.hostname === host || url.hostname === "www." + host;
  } catch {
    return false;
  }
}
