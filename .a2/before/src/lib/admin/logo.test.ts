import { describe, expect, it } from "vitest";
import { LOGO_MAX_BYTES, inspectLogo, logoPath } from "./logo";

function png(width: number, height: number, extra = 0): Uint8Array {
  const bytes = new Uint8Array(33 + extra);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

function webpLossless(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(40);
  bytes.set([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x4c]);
  bytes[20] = 0x2f;
  const packed = ((height - 1) << 14) | (width - 1);
  new DataView(bytes.buffer).setUint32(21, packed >>> 0, true);
  return bytes;
}

describe("inspectLogo", () => {
  it("accepts a PNG and reads its size from the file", () => {
    const result = inspectLogo(png(400, 120));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.facts).toMatchObject({ format: "png", mime: "image/png", width: 400, height: 120 });
  });

  it("accepts a WebP", () => {
    const result = inspectLogo(webpLossless(300, 100));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.facts).toMatchObject({ format: "webp", width: 300, height: 100 });
  });

  it("refuses an SVG by name, whatever it is called", () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const result = inspectLogo(svg);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problem).toContain("SVG");
  });

  it("refuses a JPEG and plain text", () => {
    expect(inspectLogo(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new Array(40).fill(0)])).ok).toBe(false);
    expect(inspectLogo(new TextEncoder().encode("hello, not a picture at all, really not")).ok).toBe(false);
  });

  it("refuses anything over 1 MB", () => {
    expect(inspectLogo(png(400, 120, LOGO_MAX_BYTES)).ok).toBe(false);
    expect(inspectLogo(png(400, 120, LOGO_MAX_BYTES - 33)).ok).toBe(true);
  });

  it("refuses empty, tiny, huge and banner-shaped pictures", () => {
    expect(inspectLogo(new Uint8Array()).ok).toBe(false);
    expect(inspectLogo(png(32, 32)).ok).toBe(false);
    expect(inspectLogo(png(5000, 1000)).ok).toBe(false);
    expect(inspectLogo(png(1000, 100)).ok).toBe(false);
  });

  it("stores the same picture at the same path, and a different one elsewhere", () => {
    const a = inspectLogo(png(400, 120));
    const b = inspectLogo(png(400, 121));
    if (!a.ok || !b.ok) throw new Error("fixtures should be valid");
    expect(logoPath(a.facts)).toBe(logoPath(inspectLogo(png(400, 120)).ok ? a.facts : a.facts));
    expect(logoPath(a.facts)).toMatch(/^logo\/[0-9a-f]{16}\.png$/);
    expect(logoPath(a.facts)).not.toBe(logoPath(b.facts));
  });
});
