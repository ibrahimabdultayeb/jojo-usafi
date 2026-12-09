import fs from "node:fs";
import {spawn} from "node:child_process";
const [waitFor,phase,profile,only]=process.argv.slice(2);
const deadline=Date.now()+20*60*1000;
while(true){
 try{if(JSON.parse(fs.readFileSync(waitFor,"utf8")).complete)break;}catch{}
 if(Date.now()>deadline)throw Error("Previous measurement did not complete");
 await new Promise(r=>setTimeout(r,2000));
}
const child=spawn(process.execPath,["docs/qa/AP-04/measure.mjs",phase,profile,...(only?[only]:[])],{stdio:"inherit"});
child.on("exit",code=>process.exit(code??1));
