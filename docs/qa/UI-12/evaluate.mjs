// UI-12 applies Design's K-2/K-3 conditions to fresh capture output only.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, statSync } from "node:fs";
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),"utf8"));
const data=read("measurements.json");
const expected=["sw","en"].flatMap(l=>[390,430,768,1440].map(w=>l+"-"+w));
assert.deepEqual(Object.keys(data.pages).sort(),[...expected].sort());
const rows=expected.map(key=>{
  const p=data.pages[key],s=p.badgeSimulation?.withSoldOut;
  assert.ok(s,key+" missing badge simulation");
  assert.equal(s.badge.lines,1,key);assert.equal(s.pill.lines,1,key);
  assert.ok(s.badge.h<=23 && s.pill.h<=23,key);
  assert.ok(s.pillRightPastCard<=-12 && s.badgeRightPastCard<=-12,key);
  assert.equal(s.overlap,false,key);
  const live=p.shop.badges.card;
  assert.ok(live.length>0,key+" missing live badges");
  assert.ok(live.every(b=>b.lines===1 && !b.clipped),key);
  assert.equal(p.needsTileText?.length,5,key);
  for(const t of p.needsTileText)for(const part of ["eyebrow","heading","brands","cta"]){
    assert.ok(t[part],key+" missing "+part);
    assert.equal(t[part].overlapsImageBox,null,key+" "+t.title+" "+part);
  }
  assert.equal(p.home.layout.overflowX,false,key);
  assert.deepEqual(p.errors,[],key);assert.deepEqual(p.extraErrors,[],key);
  return {key,K2:true,K3:true,badgeHeight:s.badge.h,pillHeight:s.pill.h,liveBadges:live.length,tiles:p.needsTileText.length};
});
const tiles=read("tile-after.json");
for(const c of tiles)for(const [a,b] of [[1,2],[3,4]]){
  for(const part of ["heading","image","cta"])
    assert.ok(Math.abs(c.rows[a][part].top-c.rows[b][part].top)<0.1,c.locale+c.width+part);
}
assert.ok(data.images.length<=4);
const images=data.images.map(i=>{const bytes=statSync(new URL(i.file,import.meta.url)).size;assert.ok(bytes<150000,i.file);return {file:i.file,bytes,quality:72};});
const out={server:data.base,capturedAt:data.capturedAt,bypassCSP:data.bypassCSP,rows,phoneAlignmentCases:tiles.length,images};
writeFileSync(new URL("results.json",import.meta.url),JSON.stringify(out,null,2));
console.log(JSON.stringify(out,null,2));
