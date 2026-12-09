import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
const dir=resolve("docs/qa/AP-02/fixtures");
await mkdir(dir,{recursive:true});
const manifest=[];
for(const [label,width,height] of [["square",800,800],["portrait",1500,2000],["landscape",4000,3000]]) {
 const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 800 800">
 <rect width="800" height="800" fill="#eef5fa"/><rect x="190" y="130" width="420" height="590" rx="50" fill="#195389"/>
 <rect x="310" y="65" width="180" height="90" rx="12" fill="#102d48"/><rect x="212" y="260" width="376" height="340" rx="8" fill="white"/>
 <g font-family="sans-serif" text-anchor="middle" fill="#102d48">
 <text x="400" y="310" font-size="28" font-weight="bold">TEST ASSET</text><text x="400" y="355" font-size="23">LABEL STUDY / MAJARIBIO</text>
 <text x="400" y="395" font-size="18">Not a real product</text><text x="400" y="430" font-size="16">Directions: SAMPLE TEXT ONLY</text>
 <text x="400" y="460" font-size="16">No business claims or prices</text><text x="400" y="490" font-size="16">Keep original aspect ratio</text>
 <text x="400" y="540" font-size="28" font-weight="bold">ABC 0123456789</text></g>
 <path d="M225 575 H575 M225 580 H575 M225 585 H575" stroke="#102d48" stroke-width="2"/>
 <text x="400" y="765" text-anchor="middle" font-family="sans-serif" font-size="22">AP-02 SYNTHETIC ${width} x ${height}</text></svg>`);
 for(const format of ["jpeg","png","webp"]) {
  const name=`${label}-${width}.${format}`;
  const bytes=await sharp(svg).toFormat(format,format==="png"?{compressionLevel:9}:{quality:90}).toBuffer();
  await writeFile(resolve(dir,name),bytes);
  manifest.push({name,width,height,format,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")});
 }
}
await writeFile(resolve(dir,"manifest.json"),JSON.stringify(manifest,null,2)+"\n");
console.log(manifest.map(x=>x.name+" "+x.bytes+" bytes").join("\n"));
