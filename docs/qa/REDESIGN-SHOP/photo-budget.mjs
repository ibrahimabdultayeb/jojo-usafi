// Only GET local catalogue records and originals. Variants never leave memory.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const base="http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,base);
const rows=await fetch(base+"/rest/v1/product_shelf?select=sku,image_bucket,image_path",{
  headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}, redirect:"error",
});
assert.equal(rows.status,200);
const files=await rows.json();
const page=JSON.parse(readFileSync(new URL("before-en-network.json",import.meta.url))).photos;
const widths=[160,256,384,512];
const totals=()=>({original:0,...Object.fromEntries(widths.map(w=>[w,0]))});
const summary={count:files.length,all:totals(),firstPage:totals(),firstRow:totals(),sizes:{}};
const images=[];
for(const {sku,image_bucket,image_path} of files) {
  const path=[image_bucket??"product-media",...image_path.split("/")].map(encodeURIComponent).join("/");
  const response=await fetch(base+"/storage/v1/object/public/"+path,{redirect:"error"});
  assert.equal(response.status,200);
  const original=Buffer.from(await response.arrayBuffer());
  const input=sharp(original);
  const {width,height}=await input.metadata();
  const size=width+"x"+height;
  summary.sizes[size]=(summary.sizes[size]??0)+1;
  const bytes={original:original.length};
  for(const w of widths) {
    bytes[w]=(await input.clone().resize({width:w,withoutEnlargement:true}).webp({quality:85}).toBuffer()).length;
  }
  const i=page.findIndex(p=>p.sku===sku);
  if(i>=0) images[i]={sku,source:[width,height],css:page[i].css,bytes};
  for(const [key,n] of Object.entries(bytes)) {
    summary.all[key]+=n;
    if(i>=0) summary.firstPage[key]+=n;
    if(i===0||i===1) summary.firstRow[key]+=n;
  }
}
assert.equal(images.filter(Boolean).length,page.length);
console.log(summary);
writeFileSync(new URL("photo-budget.json",import.meta.url),JSON.stringify({summary,images},null,2)+"\n");
