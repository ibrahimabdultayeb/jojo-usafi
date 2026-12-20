import { createHash } from "node:crypto";
import { readPng, readWebp } from "./media";
import { fill, getDictionary, type Dictionary } from "@/lib/i18n";

/**
 * What the shop logo is allowed to be.
 *
 * Pure functions over bytes, like `media.ts`, and for the same reason: the file
 * type is read from the file's own first bytes, never from its name or the
 * browser's claim.
 *
 * PNG and WebP only. A logo is exactly where somebody will try an SVG, and an
 * SVG is a document that can carry script, so it is refused by name with the
 * real reason. JPEG is refused too: a logo needs a transparent background to sit
 * on the header and the dark footer, and a JPEG cannot have one.
 */

import { LOGO_MAX_BYTES } from "./logo-limits";

export { LOGO_MAX_BYTES };
export const LOGO_MIN_EDGE = 64;
export const LOGO_MAX_EDGE = 4000;
/** A wordmark may be wide, but not a banner. */
export const LOGO_MAX_ASPECT = 6;

export type LogoFormat = "png" | "webp";

export interface LogoFacts {
  readonly format: LogoFormat;
  readonly mime: string;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
  readonly checksum: string;
}

export type LogoInspection = { ok: true; facts: LogoFacts } | { ok: false; problem: string };

/** `copy`: the admin's words (ADMIN-I18N); English unless a caller passes its language. */
export function inspectLogo(bytes: Uint8Array, copy: Dictionary["admin"] = getDictionary("en").admin): LogoInspection {
  const t = copy.logo;
  if (bytes.length === 0) return { ok: false, problem: copy.image.empty };

  if (bytes.length > LOGO_MAX_BYTES) {
    return {
      ok: false,
      problem: fill(t.tooBig, { size: (bytes.length / 1024 / 1024).toFixed(1) }),
    };
  }

  const head = new TextDecoder().decode(bytes.slice(0, 400)).trimStart().toLowerCase();
  if (head.startsWith("<?xml") || head.startsWith("<svg")) {
    return { ok: false, problem: t.svg };
  }

  const png = readPng(bytes);
  const webp = png ? null : readWebp(bytes);
  const size = png ?? webp;
  const format: LogoFormat | null = png ? "png" : webp ? "webp" : null;

  if (!size || !format) return { ok: false, problem: t.format };
  if (size.width <= 0 || size.height <= 0) return { ok: false, problem: copy.image.noSize };

  const shortest = Math.min(size.width, size.height);
  const longest = Math.max(size.width, size.height);
  const dims = { width: size.width, height: size.height };

  if (shortest < LOGO_MIN_EDGE) {
    return { ok: false, problem: fill(t.small, { ...dims, min: LOGO_MIN_EDGE }) };
  }
  if (longest > LOGO_MAX_EDGE) {
    return { ok: false, problem: fill(t.large, { ...dims, max: LOGO_MAX_EDGE }) };
  }
  if (longest / shortest > LOGO_MAX_ASPECT) {
    return { ok: false, problem: fill(t.shape, dims) };
  }

  return {
    ok: true,
    facts: {
      format,
      mime: format === "png" ? "image/png" : "image/webp",
      width: size.width,
      height: size.height,
      bytes: bytes.length,
      checksum: createHash("sha256").update(bytes).digest("hex"),
    },
  };
}

/**
 * Where a logo lives: `logo/<first 16 hex of the content hash>.<ext>`.
 *
 * CONTENT-ADDRESSED: the same picture is always the same path, so uploading it
 * twice cannot create a second file, and a replacement is a new path that never
 * overwrites the old logo — undoing is pointing back at the old record.
 */
export function logoPath(facts: Pick<LogoFacts, "checksum" | "format">): string {
  return `logo/${facts.checksum.slice(0, 16)}.${facts.format}`;
}
