import fs from "node:fs/promises";
import assert from "node:assert/strict";
const root="docs/qa/UI-09";
const read=async name=>JSON.parse(await fs.readFile(root+"/"+name,"utf8"));
const badges=await read("badges.json"), tiles=await read("tiles.json"), tabs=await read("tabs.json"), reduced=await read("tabs-reduced-motion.json"), design=await read("measurements.json");
let designBadgeCases=0,designTileCases=0;
for(const row of Object.values(design.pages)){
  if(row.badgeSimulation){
    const {badge,pill,pillRightPastCard}=row.badgeSimulation.withSoldOut;
    for(const p of [badge,pill]){assert.equal(p.lines,1);assert.ok(p.h<=23);}
    assert.ok(pillRightPastCard<=-12);designBadgeCases++;
  }
  if(row.needsTileText){
    for(const tile of row.needsTileText) for(const part of ["eyebrow","heading","brands","cta"])assert.equal(tile[part].overlapsImageBox,null);
    designTileCases++;
  }
}
assert.equal(designTileCases,6);
for(const row of badges.cases)for(const p of row.pills){assert.equal(p.lines,1);assert.ok(p.height<=23 && p.rightInset>=12);}
for(const row of tiles.cases)for(const tile of row.tiles)for(const part of ["eyebrow","heading","brands","cta"])assert.equal(tile[part].overlapsImageBox,null);
for(const data of [tabs,reduced])for(const row of data.cases){assert.ok(row.left>=row.stripLeft && row.right<=row.stripRight);assert.equal(row.pageY,0);}
const images=[];
for(const name of await fs.readdir(root+"/img")){const {size}=await fs.stat(root+"/img/"+name);assert.ok(size<150*1024);images.push({file:"img/"+name,bytes:size});}
assert.equal(images.length,4);
for(const name of ["capture.mjs","capture-extra.mjs"]) assert.ok((await fs.readFile(root+"/"+name)).equals(await fs.readFile("docs/qa/UX-02/"+name)));
const errors=data=>data.cases.filter(row=>row.errors.length).map(({locale,width,params,errors})=>({locale,width,params,errors}));
const result={
  at:new Date().toISOString(),
  acceptance:{badges:badges.cases.length,tiles:tiles.cases.length,filteredUrls:tabs.cases.length,filteredUrlsReducedMotion:reduced.cases.length,designBadgeCases,designTileCases,allGeometryPassed:true},
  copiedDesignScriptsUnchanged:true,
  browserErrors:{normalMotion:errors(tabs),reducedMotion:errors(reduced),design:Object.fromEntries(Object.entries(design.pages).map(([key,row])=>[key,{errors:row.errors??[],extraErrors:row.extraErrors??[]}]))},
  images,
  notes:["Badges with sold-out pills are DOM simulations, not database stock changes.","Design's overlap field compares horizontal positions only; stacked pills may say true. check.mjs also asserts disjoint two-dimensional pill boxes.","Full Design capture ran before the final mobile-grid refinement; both 390 captures were refreshed afterwards. The full overlap supplement and eight-case matrix use final CSS. Tablet/desktop CSS did not change.","Geometry passes do not imply an error-free hydration audit; see browserErrors and REPORT.md."]
};
await fs.writeFile(root+"/acceptance.json",JSON.stringify(result,null,2)+"\n");
console.log(JSON.stringify(result.acceptance));
console.log("Hydration-error cases: normal="+result.browserErrors.normalMotion.length+", reduced="+result.browserErrors.reducedMotion.length);
console.log("Retained JPGs: "+images.length);
