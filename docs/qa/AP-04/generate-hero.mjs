import sharp from "sharp";
import fs from "node:fs";
const source="public/showroom/showroom-panorama.webp",target="public/showroom/showroom-panorama.avif";
await sharp(source).avif({quality:60,effort:6}).toFile(target);
const before=await sharp(source).metadata(),after=await sharp(target).metadata();
if(before.width!==after.width||before.height!==after.height)throw Error("Dimensions changed");
console.log(JSON.stringify({source:fs.statSync(source).size,target:fs.statSync(target).size,width:before.width,height:before.height}));
