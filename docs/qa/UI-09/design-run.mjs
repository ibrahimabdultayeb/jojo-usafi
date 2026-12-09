// Run unchanged Design scripts on an owned production server; no database writes.
import fs from "node:fs/promises";
import net from "node:net";
import {spawn} from "node:child_process";
const out="docs/qa/UI-09";
for(const name of ["capture.mjs","capture-extra.mjs"]) await fs.copyFile("docs/qa/UX-02/"+name,out+"/"+name);
const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,"127.0.0.1",()=>{const p=s.address().port;s.close(()=>resolve(p));});});
const base="http://localhost:"+port;
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-p",String(port)],{windowsHide:true,stdio:"ignore"});
const stopped=new Promise(resolve=>server.once("exit",resolve));
async function run(name,only="") {
  const child=spawn(process.execPath,["--import","./"+out+"/retain-images.mjs",out+"/"+name],{windowsHide:true,stdio:"inherit",env:{...process.env,UX02_BASE:base,UX02_ONLY:only}});
  const code=await new Promise(resolve=>child.once("exit",resolve));
  if(code!==0) throw Error(name+" exited "+code);
}
try {
  for(let i=0;i<100;i++){try{await fetch(base+"/robots.txt");break;}catch{await new Promise(r=>setTimeout(r,200));}}
  await fs.writeFile("tmp/UI-09/url.txt",base);
  console.log("Design capture server: "+base);
  if(process.argv.includes("--refresh-mobile")){for(const key of ["sw-390","en-390"]) await run("capture.mjs",key);} else await run("capture.mjs");
  await run("capture-extra.mjs");
} finally {server.kill();await stopped;console.log("Server stopped.");}
