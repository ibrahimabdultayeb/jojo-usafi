import fs from "node:fs";
const phase=process.argv[2]??"before";
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
const rows=[];
for(const profile of ["mobile","desktop"]){
 const file="docs/qa/AP-04/"+phase+"-"+profile+".json";
 if(!fs.existsSync(file))continue;
 const result=JSON.parse(fs.readFileSync(file,"utf8"));
 for(const locale of ["en","sw"])for(const name of ["home","shop","category","product","cart"]){
  const cases=result.cases.filter(c=>c.locale===locale&&c.name===name);
  if(!cases.length)continue;
  const row={profile,locale,page:name,n:cases.length};
  for(const key of ["lcp","cls","inp","blocking","headerReady","jsBytes","imageBytes","initialJsBytes","initialImageBytes","scrollLongTasks","scrollBlocking","frameP95"])row[key]=median(cases.map(c=>c[key]));
  row.speed=Math.max(1,10-(row.lcp>=4000?4:row.lcp>=2500?2:0)-(row.blocking>=600?3:row.blocking>=200?1:0)-(row.inp>200?1:0));
  row.smoothness=Math.max(1,10-(row.cls>=.1?4:row.cls>=.05?2:0)-(row.inp>200?2:0)-(row.frameP95>50?2:row.frameP95>25?1:0)-(row.scrollLongTasks>0?1:0));
  rows.push(row);
 }
}
fs.writeFileSync("docs/qa/AP-04/"+phase+"-summary.json",JSON.stringify(rows,null,2)+"\n");
console.table(rows.map(r=>({...r,lcp:Math.round(r.lcp),cls:r.cls.toFixed(4),jsBytes:Math.round(r.jsBytes/1024),imageBytes:Math.round(r.imageBytes/1024),headerReady:Math.round(r.headerReady),frameP95:Math.round(r.frameP95)})));
