import fs from "node:fs";
const phase=process.argv[2]??"before",data=JSON.parse(fs.readFileSync("docs/qa/AP-06/"+phase+"-axe.json","utf8"));
const unique=new Map();
for(const row of data.cases)for(const v of row.violations)for(const node of v.nodes){const key=v.id+" "+node.html;if(!unique.has(key))unique.set(key,{id:v.id,impact:v.impact,html:node.html,target:node.target,failure:node.failureSummary,pages:[]});unique.get(key).pages.push(row.name+"/"+row.locale+"/"+row.width);}
fs.writeFileSync("docs/qa/AP-06/"+phase+"-issues.json",JSON.stringify([...unique.values()],null,2));
console.log("cases",data.cases.length,"complete",data.complete);
for(const name of [...new Set(data.cases.map(r=>r.name))]){
 const rows=data.cases.filter(r=>r.name===name);console.log(name,rows.map(r=>r.violations.reduce((s,v)=>s+v.nodes.length,0)).join("/"),[...new Set(rows.flatMap(r=>r.violations.map(v=>v.id)))].join(","));
}
