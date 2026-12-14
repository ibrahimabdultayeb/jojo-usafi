import {createClient} from '@supabase/supabase-js';
import {chromium} from 'playwright';
import {randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {localStatusEnvironment,localFetch} from '../../../scripts/lib/local-db-environment.mjs';
import {assertLocalContainers} from '../../../scripts/lib/local-db-containers.mjs';
const env=localStatusEnvironment();assertLocalContainers(env);Object.assign(process.env,env);
const db=createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{global:{fetch:localFetch()},auth:{persistSession:false}});
const ok=async q=>{const r=await q;if(r.error)throw Error(r.error.message);return r.data;};
const fixture=JSON.parse(readFileSync('docs/qa/QA-03c/results.json','utf8'));
const password=randomUUID()+randomUUID(),email='qa03c-evidence-'+randomUUID().slice(0,8)+'@jojo-usafi.test';
const user=await ok(db.auth.admin.createUser({email,password,email_confirm:true}));
await ok(db.from('admin_profiles').insert({auth_user_id:user.user.id,email,role:'manager',full_name:'LOCAL QA03C evidence',active:true}));
const orders=await ok(db.from('orders').select('id,order_number,state,payment_status,payment_method').in('id',fixture.orders));
const stock=await ok(db.from('inventory').select('on_hand,reserved,available').eq('product_id',fixture.productId).single());
assert.deepEqual(stock,{on_hand:3,reserved:0,available:3});
const movements=await ok(db.from('inventory_movements').select('kind,on_hand_delta,reserved_delta').eq('product_id',fixture.productId));
const counts=Object.fromEntries(['reservation','reservation_release','sale'].map(kind=>[kind,movements.filter(r=>r.kind===kind).length]));
assert.deepEqual(counts,{reservation:2,reservation_release:1,sale:1});
const payments=await ok(db.from('order_events').select('id').in('order_id',fixture.orders).eq('kind','payment_recorded'));assert.equal(payments.length,1);
const notes=await ok(db.from('order_staff_notes').select('order_id').in('order_id',fixture.orders));assert.equal(notes.length,0);
const browser=await chromium.launch({headless:true});
try{
const c=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await c.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
const p=await c.newPage();await p.goto('http://127.0.0.1:3003/admin/sign-in',{waitUntil:'networkidle'});
await p.getByLabel('Email address',{exact:true}).fill(email);await p.getByLabel('Password',{exact:true}).fill(password);await p.getByRole('button',{name:'Open your workspace'}).click();await p.waitForURL(u=>!u.pathname.includes('sign-in'));
for(const order of orders){await p.goto('http://127.0.0.1:3003/admin/orders/'+order.id,{waitUntil:'networkidle'});await p.getByRole('heading',{name:order.order_number,exact:true}).waitFor();await p.getByText(order.state==='completed'?'Completed':'Cancelled',{exact:true}).first().waitFor();await p.screenshot({path:'docs/qa/QA-03c/'+order.state+'.jpg',type:'jpeg',quality:45});}
await p.goto('http://127.0.0.1:3003/admin/orders',{waitUntil:'networkidle'});await p.getByRole('heading',{name:'Orders',exact:true}).waitFor();await p.screenshot({path:'docs/qa/QA-03c/orders-list.jpg',type:'jpeg',quality:45});
writeFileSync('docs/qa/QA-03c/final-check.json',JSON.stringify({checkedAt:new Date().toISOString(),status:'PASS',orders,stock,movementCounts:counts,payments:payments.length,privateNotes:notes.length},null,2));
console.log('PASS: final counts verified and settled-page screenshots captured.');
}finally{await browser.close();}
