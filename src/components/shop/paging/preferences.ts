import { fitPageSize, readPerPage, type PerPage } from "@/lib/catalogue/shop-address";

export const bands = ["phone", "tablet", "laptop"] as const;
export const choices = { phone: [1, 2], tablet: [2, 3, 4], laptop: [3, 4, 5] } as const;
export type Band = typeof bands[number];
export type Rows = Record<Band, number>;
export const preferenceKeys = { per: "jojo_shop_per", rows: "jojo_shop_rows", wide: "jojo_shop_wide" };
export const laptopQuery = "(min-width: 1024px)";

export function shopBand(width: number): Band {
  return width < 600 ? "phone" : width < 1024 ? "tablet" : "laptop";
}

export function shopPreferences(
  viewportWidth: string | null,
  cookie: (name: string) => string | undefined,
  per: string | null,
) {
  const width = Number(viewportWidth);
  const band = width > 0 ? shopBand(width) : cookie(preferenceKeys.wide) === "1" ? "laptop" : "phone";
  const wide = band === "laptop";
  const defaultPer: PerPage = wide ? 24 : 12;
  const remembered = readPerPage(cookie(preferenceKeys.per));
  const explicit = readPerPage(per);
  const override = explicit ?? remembered;
  const saved = cookie(preferenceKeys.rows) ?? "";
  const rows: Rows = { phone: 2, tablet: 3, laptop: 4 };
  bands.forEach((band, i) => {
    rows[band] = choices[band].find(n => String(n) === saved[i]) ?? rows[band];
  });
  if (explicit && explicit !== fitPageSize(explicit, false)) rows.laptop = 5;
  const perPage = fitPageSize(override ?? defaultPer, wide && rows.laptop === 5);
  return { rows, firstRow: rows[band], remembered, defaultPer, perPage, automatic: !override };
}

export type Preferences = ReturnType<typeof shopPreferences>;

export function remember(key: keyof typeof preferenceKeys, value: string) {
  const name = preferenceKeys[key];
  const age = key === "wide" ? "" : "; Max-Age=31536000";
  try {
    document.cookie = name + "=" + value + "; Path=/; SameSite=Lax" + age;
    return document.cookie.split("; ").includes(name + "=" + value);
  } catch {
    return false;
  }
}
