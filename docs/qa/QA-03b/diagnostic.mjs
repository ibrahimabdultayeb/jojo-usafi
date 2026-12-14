import {readFileSync,writeFileSync} from 'node:fs';
import {createClient} from '@supabase/supabase-js';
import {localStatusEnvironment,localFetch} from '../../../scripts/lib/local-db-environment.mjs';
Object.assign(process.env,localStatusEnvironment());
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{global:{fetch:localFetch()},auth:{persistSession:false}});
const select=readFileSync('src/lib/admin/orders.ts','utf8').match(/const ORDER_SELECT = \x60([\s\S]*?)\x60/)[1];
const result=await db.from('orders').select(select,{count:'exact'}).limit(1);
writeFileSync('docs/qa/QA-03b/order-diagnostic.json',JSON.stringify({error:result.error,count:result.count},null,2));
console.log(JSON.stringify({error:result.error,count:result.count}));
