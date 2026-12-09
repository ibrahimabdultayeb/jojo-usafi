// Summarize retained evidence without rewriting raw observations.
import fs from "node:fs/promises";
const sources={
 baseline:{source:"2a30ea57cd5ea91be0433bfa74b29f70cf4f899d",variant:"pre-UI-09",required:280},
 current:{source:"66b1f57 (application identical to 0103c70)",variant:"unmodified current",required:280},
 fragment:{source:"66b1f57 isolated source copy",variant:"keyed Fragment",required:280},
 final:{source:"7cc1149",variant:"applied keyed Fragment, root production build",required:56},
 candidate:{source:"66b1f57 isolated source copy",variant:"REJECTED outer Suspense trial",required:280},
 "trace-suspension":{source:"2a30ea5 production build",variant:"browser-only React diagnostic injection",required:28},
};
const results=[];
for(const [name,source] of Object.entries(sources)){
 const data=JSON.parse(await fs.readFile("docs/qa/AP-03/"+name+".json","utf8"));
 const cases=data.runs.flatMap(r=>r.cases);
 results.push({name,...source,launcherCheckout:data.revision,visits:cases.length,complete:cases.length===source.required&&!data.failure,
 serverStopped:data.serverStopped,summary:data.summary,
 runs:data.runs.map(r=>({run:r.run,motion:r.motion,visits:r.cases.length,hydration:r.cases.filter(c=>c.errors.some(e=>/#418|hydration|hydrated/i.test(e))).length})),
 failures:cases.filter(c=>c.errors.some(e=>/#418|hydration|hydrated/i.test(e))).map(c=>({locale:c.locale,width:c.width,params:c.params})),
 routeChecks:data.routeChecks});
}
const output={task:"AP-03",predatesUI09:true,component:"src/views/StorefrontLayout.tsx main#main",
 mismatch:{expected:"MAIN",actual:"comment $ or $~ inside MAIN",userTextMismatch:false,childPayloadStatus:"blocked"},
 fix:"keyed Fragment around streamed children; no additional DOM or loading boundary",
 appliedFiles:["src/views/StorefrontLayout.tsx"],protectedFrontendFilesChanged:[],
 offline:{typecheck:"PASS",lint:"PASS",build:"PASS",testFiles:45,tests:569},
 development:{fullDiffCaptured:false,firstAttempt:"17 cases then strict locator failure due to duplicate streamed shell",secondAttempt:"18 cases without hydration error; deliberately terminated process tree"},
 evidence:"Production Chromium browser checks and browser-only React throw-site tracing; public catalogue reads; no authenticated tests or database writes",
 results};
await fs.writeFile("docs/qa/AP-03/summary.json",JSON.stringify(output)+"\n");
if(results.some(r=>!r.complete||!r.serverStopped))process.exitCode=1;
