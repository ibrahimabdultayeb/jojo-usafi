import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { inspectImage, MAX_BYTES } from "./media";
const fixtures = [["square-800",800,800],["portrait-1500",1500,2000],["landscape-4000",4000,3000]] as const;
describe("AP-02 encoded fixtures: no storage or database", () => {
 for (const [name,width,height] of fixtures) for (const format of ["jpeg","png","webp"] as const) {
  it(name+"."+format+" reports decoded dimensions",async()=>{
   const bytes=readFileSync("docs/qa/AP-02/fixtures/"+name+"."+format);
   expect(await sharp(bytes).metadata()).toMatchObject({width,height});
   expect(inspectImage(bytes)).toMatchObject({ok:true,facts:{width,height,format,bytes:bytes.length}});
  });
 }
 it("accepts the byte boundary and refuses oversized bytes",()=>{
  const original=readFileSync("docs/qa/AP-02/fixtures/square-800.png");
  const near=new Uint8Array(MAX_BYTES); near.set(original);
  expect(inspectImage(near).ok).toBe(true);
  expect(inspectImage(new Uint8Array(MAX_BYTES+1)).ok).toBe(false);
 });
 it("reads non-square lossy VP8 dimensions",async()=>{
  const bytes=await sharp({create:{width:1000,height:1300,channels:3,background:"#124568"}}).webp().toBuffer();
  expect(bytes.toString("ascii",12,16)).toBe("VP8 ");
  expect(inspectImage(bytes)).toMatchObject({ok:true,facts:{width:1000,height:1300}});
 });
});
