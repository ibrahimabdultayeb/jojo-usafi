import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
const before=JSON.parse(await readFile("docs/qa/AP-02/before.json","utf8"));
const after=JSON.parse(await readFile("docs/qa/AP-02/after.json","utf8"));
assert.equal(before.rows.length,162); assert.equal(after.rows.length,162);
for(let i=0;i<162;i++){
 const b=before.rows[i],a=after.rows[i];
 assert.equal(a.file,b.file);assert.equal(a.context,b.context);assert.equal(a.viewport,b.viewport);assert.equal(a.dpr,b.dpr);
 assert.deepEqual(a.rendered,b.rendered);
 assert.ok(Math.abs(a.delivered[0]/a.delivered[1]-a.original[0]/a.original[1])<0.015);
 assert.ok(a.bodyBytes<b.bodyBytes,"Expected smaller fixture delivery: "+a.file);
}
for(const name of ["portrait-1500.png","landscape-4000.png","portrait-1500.webp"]){
 const original=await sharp("docs/qa/AP-02/fixtures/"+name).metadata();
 const row=after.rows.find(r=>r.file===name&&r.context==="detail"&&r.dpr===2);
 const bytes=Buffer.from(await (await fetch(row.requestedURL,{headers:{Accept:"image/webp"}})).arrayBuffer());
 const delivered=await sharp(bytes).metadata();
 assert.equal(delivered.hasAlpha,original.hasAlpha);
}
let md=`# AP-02 local delivery measurements

No new dependencies. Synthetic test assets only; no live storage fetches, uploads or database calls.

## Method

Commands: \`node docs/qa/AP-02/generate.mjs\`, \`node docs/qa/AP-02/measure.mjs before\`, \`node docs/qa/AP-02/measure.mjs after\`, \`node docs/qa/AP-02/summarize.mjs\`.
Run the isolated Next harness with \`npx next dev docs/qa/AP-02/harness -p 3004\`. Baseline delivery config is in commit c980776; after uses the root images configuration.
Browser: Chromium ${after.browser}, Windows; actual widths 390/1440/3440 CSS px and DPR 1/2 asserted. Each phase covers 9 assets x 3 contexts x 3 widths x 2 DPR = 162 cases. Real ProductPhoto is imported unchanged; controlled wrapper CSS supplies thumbnail 80px, mobile card 171px, desktop card 250px, mobile detail 358px and desktop detail 560px. This is an isolated delivery measurement, not a whole-page layout audit.

Each case first loads the real image and records browser currentSrc, sizes, srcset, density-corrected natural dimensions and CSS box. The selected response is decoded with Sharp to obtain its actual encoded dimensions. Five subsequent cold browser fetches use that exact URL and the original image Accept header with browser cache disabled. The table shows median Resource Timing transferSize and min/max; body bytes are verified from all five responses. This measures bytes, not speed. Cache is then enabled and two same-URL fetches record the warm transfer. Origin/optimizer caches were not purged: this is cold browser cache, not a cold CDN benchmark. Resource Timing includes the browser's 300-byte header estimate, not packet-capture wire bytes.

No network/CPU throttling or latency/Core Web Vitals claims. All browser requests assert localhost. Local original image response cache headers remain identical across phases; optimized response headers are Next's defaults, an intentional delivery difference. Blank srcset/sizes before means the unoptimized setting omitted responsive hints. Exact full srcset, sizes, natural dimensions and URLs are in before.json and after.json.

## Bounded correction and width choice

The images block now enables Next responsive optimization and allows remote fetching only from the configured public-storage origin/path. No upload bytes, records or URLs are rewritten. Existing minimum accepted short edge remains 600px. Keep Next's default candidate widths: the existing 80px thumbnail hint selects at least 96px at DPR 1 and 256px at DPR 2. Desktop 560px detail selects 640px / 1200px candidates, covering the 560 / 1120 device-pixel requirement. Existing 800px originals are not enlarged by the optimizer. This preserves label inspection in detail views instead of permanently shrinking every upload to a thumbnail. Quality remains Next's default 75, measured here; it is not a newly invented upload requirement.

Desktop detail before/after screenshots were visually inspected: no crop or aspect change; synthetic headings and label copy remain readable at the tested size. Tiny thumbnail text is not claimed to be readable. Original synthetic landscape JPEG has black side margins (from its transparent SVG letterbox); those margins are preserved, not introduced by the fix. PNG/WebP alpha preservation and all 162 delivered aspect ratios are asserted by summarize.mjs.

## Selected impact: 4000 x 3000 JPEG, desktop DPR 2

| Context | Before body bytes | After body bytes | Reduction | After encoded pixels |
|---|---:|---:|---:|---|
`;
for(const a of after.rows.filter(r=>r.file==="landscape-4000.jpeg"&&r.viewport===1440&&r.dpr===2)){
 const b=before.rows.find(r=>r.file===a.file&&r.viewport===a.viewport&&r.dpr===a.dpr&&r.context===a.context);
 md+="| "+[a.context,b.bodyBytes,a.bodyBytes,((1-a.bodyBytes/b.bodyBytes)*100).toFixed(1)+"%",a.delivered.join(" x ")].join(" | ")+" |\n";
}
md+="\n## Full measurement table\n\nEach row includes the actual selected URL. Full candidate strings are retained in JSON to keep this table readable. Rendered values are image element boxes; object-contain/padding reduces the painted product area.\n";
for(const data of [before,after]){
 md+="\n### "+data.phase+"\n\n| Asset / context | Viewport / DPR | Original px | Delivered px | Natural CSS px | Rendered CSS px | Body B | Transfer B median [range] | Warm B | Requested URL |\n|---|---|---|---|---|---|---:|---|---:|---|\n";
 for(const r of data.rows) md+="| "+[r.file+" / "+r.context,r.viewport+" / "+r.dpr,r.original.join("x"),r.delivered.join("x"),r.natural.join("x"),r.rendered.join("x"),r.bodyBytes,r.transferBytes+" ["+r.range.join(",")+"]",r.warmTransferBytes,r.requestedURL].join(" | ")+" |\n";
}
md+="\n## Limits\n\nThese simple, label-heavy assets compress differently from real photography. Fixture savings are not estimates of production transfer cost. Remote allow-list matching is unit-tested using a fake host; actual deployed optimizer access, cache/quota behaviour and live media metadata remain untested. No screen-reader/device claim applies to this image-delivery exercise.\n";
await writeFile("docs/qa/AP-02/measurements.md",md);
console.log("PASS: 162 before/after pairs; all smaller, aspect/geometry preserved; alpha controls pass");
