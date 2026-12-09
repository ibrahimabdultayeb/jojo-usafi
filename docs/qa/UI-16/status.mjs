import assert from "node:assert/strict";
import fs from "node:fs";
const base=process.env.UI16_BASE ?? process.env.SEO03_BASE ?? "http://localhost:3016";
const rows=[];
for(const [path,status] of [
["/this-does-not-exist",404],["/sw/haipo",404],["/a/b/c",404],["/product/",404],
["/product/no-such-thing",404],["/sw/product/no-such-thing",404],
["/",200],["/sw",200],["/shop",200],["/product/multix-multipurpose-detergent-lemon-fresh-5lt",200]]) {
 const r=await fetch(base+path);
 const html=await r.text();
 const row={path,status:r.status,title:html.match(/<title>(.*?)<\/title>/)?.[1],noindex:/name="robots" content="[^"]*noindex/.test(html),productJsonLd:/<script type="application\/ld\+json">/.test(html)};
 rows.push(row);
 assert.equal(r.status,status,path);
 if(status===404){assert.ok(row.noindex,path);assert.equal(row.productJsonLd,false,path); assert.ok(html.includes("recovery-title"),path);}
}
fs.writeFileSync(process.env.UI16_STATUS_FILE ?? "docs/qa/UI-16/status.json",JSON.stringify(rows,null,2)+"\n");
console.log(rows);
