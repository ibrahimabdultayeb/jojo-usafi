import { afterEach, describe, expect, it, vi } from "vitest";
import { hasRemoteMatch } from "next/dist/shared/lib/match-remote-pattern";
import { getImgProps } from "next/dist/shared/lib/get-img-props";
import { imageConfigDefault } from "next/dist/shared/lib/image-config";
import defaultLoader from "next/dist/shared/lib/image-loader";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
async function config(url?: string) {
 vi.stubEnv("APP_ENV","staging");
 vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL",url);
 vi.resetModules();
 return (await import("../../../next.config")).default.images!;
}
describe("bounded image delivery configuration",()=>{
 it("allows only configured public storage, preserving existing asset URLs",async()=>{
  const images=await config("https://fixture-storage.example");
  const patterns=images.remotePatterns ?? [];
  expect(hasRemoteMatch([],patterns,new URL("https://fixture-storage.example/storage/v1/object/public/product-media/TEST/photo.jpg"))).toBe(true);
  expect(hasRemoteMatch([],patterns,new URL("https://fixture-storage.example/storage/v1/object/public/website-media/banner.webp"))).toBe(true);
  for(const url of ["https://other.example/storage/v1/object/public/product-media/a.jpg","https://fixture-storage.example/storage/v1/object/sign/product-media/a.jpg","https://fixture-storage.example/auth/v1/a.jpg","http://fixture-storage.example/storage/v1/object/public/product-media/a.jpg"]) {
   expect(hasRemoteMatch([],patterns,new URL(url))).toBe(false);
  }
 });
 it("allows no remote hosts when configuration is absent",async()=>{
  const images=await config();
  expect(images.remotePatterns).toEqual([]);
  expect(images.unoptimized).toBe(false);
 });
 it("emits real responsive candidates using existing thumb/card/detail hints",async()=>{
  const images=await config("https://fixture-storage.example");
  for(const sizes of ["80px","(min-width: 1280px) 250px, (min-width: 1024px) 230px, (min-width: 768px) 33vw, 50vw","(min-width: 1024px) 560px, 100vw"]) {
   const {props}=getImgProps({src:"/fixture.jpg",width:4000,height:3000,alt:"test",sizes},{defaultLoader,imgConf:{...imageConfigDefault,...images}});
   expect(props.sizes).toBe(sizes);
   expect(props.srcSet).toContain("/_next/image?");
   expect(props.srcSet).toContain("w=1200");
   expect(props.src).toContain("url=%2Ffixture.jpg");
   expect(props.width).toBe(4000);
   expect(props.height).toBe(3000);
  }
 });
});
