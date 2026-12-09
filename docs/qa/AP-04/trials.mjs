// Applies one reviewable source trial at a time; no database or hosting changes.
import fs from "node:fs";
import assert from "node:assert/strict";
const trial=process.argv[2];
function replace(file,before,after){
 const source=fs.readFileSync(file,"utf8");assert.ok(source.includes(before),file+" match missing");
 fs.writeFileSync(file,source.replaceAll(before,after));
}
if(trial==="viewport"){
 replace("src/views/StorefrontLayout.tsx",'className="relative z-0 flex w-full flex-col bg-white"','className="relative z-0 flex min-h-[calc(100svh-var(--showroom-nav-height))] w-full flex-col bg-white"');
}else if(trial==="prefetch"){
 replace("src/components/product/ProductCard.tsx",'href={href}','href={href} prefetch={false}');
}else if(trial==="hero"){
 const file="src/components/home/Showroom.tsx",s=fs.readFileSync(file,"utf8");
 const begin=s.indexOf('          <Image className="showroom-backdrop"');
 const end=s.indexOf(' />',begin)+3;
 assert.ok(begin>0&&end>begin);
 const old=s.slice(begin,end);
 const replacement='          <picture>\n            <source srcSet="/showroom/showroom-panorama.avif" type="image/avif" />\n'+old.replace('          <Image','            <Image').replace(' priority />',' loading="eager" fetchPriority="high" />')+'\n          </picture>';
 fs.writeFileSync(file,s.slice(0,begin)+replacement+s.slice(end));
 replace("src/views/showroom.css",'background-image: url("/showroom/showroom-panorama.webp");','background-image: url("/showroom/showroom-panorama.webp"); background-image: image-set(url("/showroom/showroom-panorama.avif") type("image/avif"), url("/showroom/showroom-panorama.webp") type("image/webp"));');
}else if(trial==="motion"){
 replace("src/components/home/LogoLoop.tsx",'import { useMemo } from "react";','import { useMemo } from "react";\nimport { useShowroomMotion } from "@/components/layout/ShowroomMotion";');
 const file="src/components/home/LogoLoop.tsx";let s=fs.readFileSync(file,"utf8");
 const a=s.indexOf("  // Autoplay"),b=s.indexOf("  const items",a);assert.ok(a>0&&b>a);
 s=s.slice(0,a)+'  // Keep the clipped loop and hover/focus pause; stop travel for reduced motion.\n  const { reduced } = useShowroomMotion();\n'+s.slice(b);
 fs.writeFileSync(file,s.replace('reducedMotion={false}','reducedMotion={reduced}'));
}else throw Error("Unknown trial");
