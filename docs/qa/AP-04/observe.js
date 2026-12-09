window.ap04={vitals:{},longTasks:[],shifts:[],headerReady:null};
const record=m=>{window.ap04.vitals[m.name]={value:m.value,rating:m.rating,element:m.attribution?.element||m.attribution?.interactionTarget||null,url:m.attribution?.url||null};};
webVitals.onLCP(record,{reportAllChanges:true});webVitals.onCLS(record,{reportAllChanges:true});webVitals.onINP(record,{reportAllChanges:true});webVitals.onFCP(record);
new PerformanceObserver(list=>{for(const e of list.getEntries())window.ap04.longTasks.push({start:e.startTime,duration:e.duration});}).observe({type:"longtask",buffered:true});
new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.ap04.shifts.push({start:e.startTime,value:e.value,sources:e.sources?.map(s=>({node:s.node?.tagName,cls:s.node?.className,previous:s.previousRect,current:s.currentRect}))});}).observe({type:"layout-shift",buffered:true});
const header=()=>{const e=document.querySelector('[data-qa-anchor="cart"]');if(e&&Object.keys(e).some(k=>k.startsWith("__reactProps$"))){window.ap04.headerReady=performance.now();}else requestAnimationFrame(header);};requestAnimationFrame(header);
