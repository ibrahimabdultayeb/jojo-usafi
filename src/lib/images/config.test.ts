import { afterEach, describe, expect, it, vi } from "vitest";
import { hasRemoteMatch } from "next/dist/shared/lib/match-remote-pattern";
import { getImgProps } from "next/dist/shared/lib/get-img-props";
import { imageConfigDefault } from "next/dist/shared/lib/image-config";
import defaultLoader from "next/dist/shared/lib/image-loader";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
async function config(optimization?: string, url: string | undefined = "https://fixture-storage.example") {
  vi.stubEnv("APP_ENV", "staging");
  vi.stubEnv("NEXT_IMAGE_OPTIMIZATION", optimization);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
  vi.resetModules();
  return (await import("../../../next.config")).default.images!;
}

describe("opt-in image delivery configuration", () => {
  it.each([undefined, "", "off", "ON", "true", "1", " on", "on "])(
    "keeps originals and no remote patterns for %s",
    async (value) => {
      const images = await config(value);
      expect(images.unoptimized).toBe(true);
      expect(images.remotePatterns).toEqual([]);
      for (const src of ["/showroom/example.webp", "https://fixture-storage.example/storage/v1/object/public/product-media/a.jpg"]) {
        const { props } = getImgProps(
          { src, width: 4000, height: 3000, alt: "test", sizes: "80px" },
          { defaultLoader, imgConf: { ...imageConfigDefault, ...images } },
        );
        expect(props.src).toBe(src);
        expect(props.srcSet).toBeUndefined();
      }
    },
  );
  it("enables only exact on and restricts remote images to this project's public storage", async () => {
    const images = await config("on");
    expect(images.unoptimized).toBe(false);
    const patterns = images.remotePatterns ?? [];
    for (const bucket of ["product-media", "website-media"]) {
      expect(hasRemoteMatch([], patterns, new URL("https://fixture-storage.example/storage/v1/object/public/" + bucket + "/photo.jpg"))).toBe(true);
    }
    for (const url of [
      "https://other.example/storage/v1/object/public/product-media/a.jpg",
      "https://fixture-storage.example/storage/v1/object/sign/product-media/a.jpg",
      "https://fixture-storage.example/auth/v1/a.jpg",
      "http://fixture-storage.example/storage/v1/object/public/product-media/a.jpg",
    ]) expect(hasRemoteMatch([], patterns, new URL(url))).toBe(false);
  });
  it("allows no remote hosts when on but the storage origin is absent", async () => {
    vi.stubEnv("APP_ENV", "staging");
    vi.stubEnv("NEXT_IMAGE_OPTIMIZATION", "on");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", undefined);
    vi.resetModules();
    const images = (await import("../../../next.config")).default.images!;
    expect(images.remotePatterns).toEqual([]);
    expect(images.unoptimized).toBe(false);
  });
  it("emits responsive candidates only when opted in", async () => {
    const images = await config("on");
    for (const sizes of ["80px", "(min-width: 1280px) 250px, (min-width: 1024px) 230px, (min-width: 768px) 33vw, 50vw", "(min-width: 1024px) 560px, 100vw"]) {
      const { props } = getImgProps(
        { src: "/fixture.jpg", width: 4000, height: 3000, alt: "test", sizes },
        { defaultLoader, imgConf: { ...imageConfigDefault, ...images } },
      );
      expect(props.sizes).toBe(sizes);
      expect(props.srcSet).toContain("/_next/image?");
      expect(props.srcSet).toContain("w=1200");
      expect(props.width).toBe(4000);
      expect(props.height).toBe(3000);
    }
  });
});
