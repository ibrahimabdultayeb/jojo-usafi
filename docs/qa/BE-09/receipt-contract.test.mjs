import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanupRequest,verifyCleanupResult } from "./receipt-contract.mjs";
const binding={owner:"00000000-0000-4000-8000-000000000001",
 runId:"00000000-0000-4000-8000-000000000002",projectRef:"dyjhacbbedytcstxxjzl",
 marker:"QA-RUN:00000000-0000-4000-8000-000000000002"};
const receipt={table:"customers",column:"notes",id:"00000000-0000-4000-8000-000000000003",
 marker:binding.marker,confirmed:true};
const result={projectRef:binding.projectRef,runId:binding.runId,count:1,
 deleted:[{table:receipt.table,id:receipt.id,count:1}]};
test("confirmed exact request and response pass without mutating input",()=>{
 const original=structuredClone(receipt);
 const request=cleanupRequest(binding,[receipt]);
 assert.equal(verifyCleanupResult(request,result),true);
 assert.deepEqual(receipt,original);
});
test("binding, receipt, arbitrary identifiers, markers and duplicates fail closed",()=>{
 for(const bad of [{owner:"bad"},{runId:null},{projectRef:"production"},{marker:"QA-RUN:other"}]) {
   assert.throws(()=>cleanupRequest({...binding,...bad},[receipt]),/BLOCKED/);
 }
 for(const bad of [{confirmed:false},{confirmed:undefined},{column:"phone_e164"},
   {table:"customers; delete from orders"},{table:"__proto__"},{id:"invalid"},{marker:"other"}]) {
   assert.throws(()=>cleanupRequest(binding,[{...receipt,...bad}]),/BLOCKED/);
 }
 assert.throws(()=>cleanupRequest(binding,[]),/BLOCKED/);
 assert.throws(()=>cleanupRequest(binding,[receipt,receipt]),/BLOCKED/);
});
test("orders require attempt binding and product SKU is exact, never a prefix",()=>{
 assert.throws(()=>cleanupRequest(binding,[{...receipt,table:"orders",column:"customer_note"}]),/BLOCKED/);
 const product={...receipt,table:"products",column:"sku",marker:"ZZ00000000000040008000000000000002-P1"};
 assert.equal(cleanupRequest(binding,[product]).receipts[0].marker,product.marker);
 assert.throws(()=>cleanupRequest(binding,[{...product,marker:product.marker+"-OTHER"}]),/BLOCKED/);
});
test("unknown, partial, duplicate and mismatched cleanup replies retain lease by throwing",()=>{
 const request=cleanupRequest(binding,[receipt]);
 for(const response of [null,{}, {...result,count:0},{...result,runId:binding.owner},
   {...result,projectRef:"production"},{...result,deleted:[]},
   {...result,deleted:[{...result.deleted[0],count:0}]},
   {...result,deleted:[{...result.deleted[0],id:binding.owner}]}]) {
   assert.throws(()=>verifyCleanupResult(request,response),/BLOCKED/);
 }
 const other={...receipt,id:"00000000-0000-4000-8000-000000000004"};
 assert.throws(()=>verifyCleanupResult(cleanupRequest(binding,[receipt,other]),
   {...result,count:2,deleted:[result.deleted[0],result.deleted[0]]}),/BLOCKED/);
});
