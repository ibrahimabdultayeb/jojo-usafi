// Local production server; GET-only checks. Always stop the owned child.
// Existing SEO capture is run unchanged; its historical files are restored.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import net from "node:net";
import { spawn } from "node:child_process";
import path from "node:path";
const root = path.resolve("docs/qa/UI-08");
const slug = "multix-multipurpose-detergent-lemon-fresh-5lt";
const names = ["summary", "product_"+slug, "sw_product_"+slug, "product_seo-02b-no-such-product", "sw_product_seo-02b-no-such-product"];
const original = new Map();
for (const name of names) original.set(name, await fs.readFile("docs/qa/SEO-02/rendered/"+name+".txt"));
const port = await new Promise(resolve => { const socket = net.createServer(); socket.listen(0,"127.0.0.1",()=>{ const port=socket.address().port;socket.close(()=>resolve(port)); }); });
const base = "http://localhost:"+port;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next","start","-p",String(port)], {windowsHide:true,stdio:"ignore"});
const ended = new Promise(resolve=>server.once("exit",resolve));
async function ready() {
  for(let i=0;i<120;i++){ if(server.exitCode !== null) throw Error("Next exited early"); try {await fetch(base+"/robots.txt");return;}catch{} await new Promise(r=>setTimeout(r,500)); }
  throw Error("Next startup timeout");
}
try {
  await ready();
  await fs.mkdir("tmp/UI-08",{recursive:true});
  await fs.writeFile("tmp/UI-08/preview-url.txt",base);
  const output = await new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,["docs/qa/SEO-02/capture.mjs",base,slug],{windowsHide:true,stdio:["ignore","pipe","pipe"]});
    let out=""; child.stdout.on("data",x=>out+=x); child.stderr.on("data",x=>out+=x);
    child.once("error",reject);child.once("exit",code=>code===0?resolve(out):reject(Error("Capture exit "+code)));
  });
  assert.doesNotMatch(output,/FAILED:/);
  await fs.writeFile(path.join(root,"capture.txt"),output);
  for(const name of names) {
    const current=await fs.readFile("docs/qa/SEO-02/rendered/"+name+".txt","utf8");
    if(name!=="summary") await fs.writeFile(path.join(root,name+".txt"),current);
    if(name.endsWith(slug)){
      const json=text=>JSON.parse(text.slice(text.indexOf("\n{")));
      assert.deepEqual(json(current),json(original.get(name).toString()),"JSON-LD unchanged from SEO-02b");
    }
  }
  for(const prefix of ["","/sw"]){
    for(const agent of ["Mozilla/5.0","Googlebot","bingbot"]){
      const response=await fetch(base+prefix+"/product/ui08-unknown-"+Date.now(),{headers:{"user-agent":agent}});
      const html=await response.text();
      assert.equal(response.status,404);
      assert.ok(html.includes('NEXT_HTTP_ERROR_FALLBACK;404'));
      assert.ok(html.includes(prefix ? "Ukurasa haukupatikana" : "Page not found"),"localized not-found page");
      assert.ok(!html.includes('type="application/ld+json"'));
    }
  }
  console.log(output.trim());
  console.log("PASS: six fresh unknown-slug requests (browser/Googlebot/Bingbot, EN/SW), not-found HTML; known JSON-LD identical to SEO-02b.");
  if(process.argv.includes("--browser")) {
    const {checkLoading}=await import("./verify-loading.mjs");
    await checkLoading(base,slug);
  }
  if(process.argv.includes("--preview")) await new Promise(resolve=>setTimeout(resolve,30000));
} finally {
  for(const [name,bytes] of original) await fs.writeFile("docs/qa/SEO-02/rendered/"+name+".txt",bytes);
  server.kill();
  await ended;
  console.log("Owned Next server stopped.");
}
