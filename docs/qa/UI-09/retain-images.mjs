// Keep only the four requested evidence images. Design scripts remain byte-identical.
import fs from "node:fs";
import {syncBuiltinESMExports} from "node:module";
import path from "node:path";
const retained=new Set(["en-390-home-needs.jpg","sw-390-home-needs.jpg","en-390-SIMULATED-badge-soldout.jpg","sw-390-SIMULATED-badge-soldout.jpg"]);
const write=fs.writeFileSync;
fs.writeFileSync=function(file,data,...args){
  if(typeof file==="string" && /\.jpg$/i.test(file)) {
    if(!retained.has(path.basename(file))) return;
    if(data.length>=150*1024) throw Error("Evidence JPG exceeds 150 KB: "+path.basename(file));
  }
  return write.call(this,file,data,...args);
};
syncBuiltinESMExports();
