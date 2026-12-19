import { createHash } from "node:crypto";
import { readPng, readWebp } from "./media";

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

export function inspectLogo(bytes: Uint8Array): LogoInspection {
  if (bytes.length === 0) return { ok: false, problem: "That file is empty." };

  if (bytes.length > LOGO_MAX_BYTES) {
    return {
      ok: false,
      problem: `That file is ${(bytes.length / 1024 / 1024).toFixed(1)}MB. A logo may be at most 1MB.`,
    };
  }

  const head = new TextDecoder().decode(bytes.slice(0, 400)).trimStart().toLowerCase();
  if (head.startsWith("<?xml") || head.startsWith("<svg")) {
    return { ok: false, problem: "SVG files are not accepted — they can carry code. Export the logo as a PNG or WebP picture instead." };
  }

  const png = readPng(bytes);
  const webp = png ? null : readWebp(bytes);
  const size = png ?? webp;
  const format: LogoFormat | null = png ? "png" : webp ? "webp" : null;

  if (!size || !format) return { ok: false, problem: "That is not a PNG or WebP picture. Save the logo as one of those and try again." };
  if (size.width <= 0 || size.height <= 0) return { ok: false, problem: "That picture reports no size, so it cannot be checked." };

  const shortest = Math.min(size.width, size.height);
  const longest = Math.max(size.width, size.height);

  if (shortest < LOGO_MIN_EDGE) {
    return { ok: false, problem: `That picture is ${size.width}×${size.height}. A logo needs at least ${LOGO_MIN_EDGE} pixels on its shortest side.` };
  }
  if (longest > LOGO_MAX_EDGE) {
    return { ok: false, problem: `That picture is ${size.width}×${size.height}. Keep a logo under ${LOGO_MAX_EDGE} pixels on its longest side.` };
  }
  if (longest / shortest > LOGO_MAX_ASPECT) {
    return { ok: false, problem: `That picture is ${size.width}×${size.height}, which is too long and thin for a logo.` };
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
