import fs from "node:fs";
const phase=process.argv[2]??"before";
const r=JSON.parse(fs.readFileSync("docs/qa/UI-19/"+phase+"-mobile.json","utf8"));
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
const rows=[];
for(const locale of ["en","sw"])for(const name of ["home","shop","category","product","cart"]){
const cases=r.cases.filter(c=>c.locale===locale&&c.name===name);
if(cases.length!==3)throw Error("Expected three runs "+locale+" "+name);
rows.push({locale,name,header:Math.round(median(cases.map(c=>c.headerReady))),blocking:Math.round(median(cases.map(c=>c.blocking))),lcp:Math.round(median(cases.map(c=>c.lcp))),cls:median(cases.map(c=>c.cls)),jsBytes:median(cases.map(c=>c.initialJsBytes)),errors:cases.flatMap(c=>c.errors)});
}
fs.writeFileSync("docs/qa/UI-19/"+phase+"-summary.json",JSON.stringify(rows,null,2));console.table(rows);
