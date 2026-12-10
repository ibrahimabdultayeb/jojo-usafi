import fs from "node:fs";
import {execFileSync} from "node:child_process";
import assert from "node:assert/strict";
const reviewed={"src/lib/commerce/actions.ts":"043068fb56463dff6354c16d8ca7d526bde1b92a","src/lib/commerce/checkout.ts":"58a83e097fcc2694947ac27606b36e253efab80a","supabase/migrations/20260909140000_commerce.sql":"144045a4c1ea1d38de26cc16fd9def84bf57fc5f"};
for(const [file,hash] of Object.entries(reviewed))assert.equal(execFileSync("git",["hash-object",file],{encoding:"utf8"}).trim(),hash,"Read-only review changed: "+file);
const manifest=JSON.parse(fs.readFileSync(".next/server/server-reference-manifest.json","utf8")).node;
const id=name=>Object.entries(manifest).find(([,v])=>v.exportedName===name)?.[0];
const quote=id("quoteAction"),track=id("trackOrderAction");assert.ok(quote&&track);
export async function guard(context,events,delay=0){
 await context.route("**/*",async route=>{
  const request=route.request(),url=new URL(request.url()),action=request.headers()["next-action"];
  if(["GET","HEAD","OPTIONS"].includes(request.method()))return route.continue();
  if(url.origin==="http://localhost:3015"&&request.method()==="POST"&&((action===quote&&/^\/(sw\/)?checkout$/.test(url.pathname))||(action===track&&/^\/(sw\/)?track-order$/.test(url.pathname)))){
   if(delay)await new Promise(resolve=>setTimeout(resolve,delay)); events.push({allowed:action===quote?"read-only quote":"invalid tracking",path:url.pathname});return route.continue();
  }
  events.push({blocked:request.method(),path:url.pathname});return route.abort();
 });
}
