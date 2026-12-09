const fs = require("node:fs");
for (const locale of ["en", "sw"]) {
 const path = "src/lib/i18n/dictionaries/" + locale + ".ts";
 let s=fs.readFileSync(path,"utf8");
 const copy=locale==="en" ? {
 title:"We couldn’t find that page", body:"The link may have changed. Let’s help you find what you need.", cta:"Back to the shop"
 } : {title:"Ukurasa haukupatikana",body:"Huenda kiungo kimebadilika. Tafuta unachohitaji hapa.",cta:"Rudi dukani"};
 const recovery=locale==="en" ? {
 pause:"A brief pause",title:"This page couldn’t load",body:"Please try again, or return home to continue shopping.",retry:"Try again",home:"Back home",contact:"Need a hand? Contact us",browse:"Find your way to the right shelf",
 adminTitle:"We couldn’t load this page",adminBody:"Try again to load the latest workspace information.",adminMissingTitle:"We couldn’t find that page",adminMissingBody:"The link may be outdated, or this item may no longer be available.",adminHome:"Back to overview"
 } : {
 pause:"Subiri kidogo",title:"Ukurasa haujapakia",body:"Jaribu tena, au rudi mwanzo kuendelea kununua.",retry:"Jaribu tena",home:"Rudi mwanzo",contact:"Unahitaji msaada? Wasiliana nasi",browse:"Tafuta bidhaa unazohitaji",
 adminTitle:"Ukurasa haujapakia",adminBody:"Jaribu tena kupakia taarifa za sasa.",adminMissingTitle:"Ukurasa haukupatikana",adminMissingBody:"Huenda kiungo kimepitwa na wakati au taarifa hizi hazipo tena.",adminHome:"Rudi muhtasari"
 };
 s=s.replace(/  notFound: \{[\s\S]*?\n  \},/, "  notFound: "+JSON.stringify(copy,null,2)+",\n  recovery: "+JSON.stringify(recovery,null,2)+",");
 fs.writeFileSync(path,s);
}
