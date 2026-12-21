import { sql, env } from "./local.mjs";
import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync } from "node:fs";
if (sql("select count(*) from public.products") === "0") sql(readFileSync(new URL("./fixture.sql",import.meta.url),"utf8"));
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
const files = readdirSync("public/products").filter(f=>f.endsWith(".webp")).slice(0,8);
const paths = sql("select storage_path from media_assets where storage_path ~ '^LP-[0-9]{3}/local.webp$' order by storage_path").split("\n");
if (paths.length !== 171) throw Error("Unexpected fixture");
for (let i=0; i<paths.length; i+=8) await Promise.all(paths.slice(i,i+8).map(async (path,j) => {
  const {error}=await db.storage.from("product-media").upload(path,readFileSync("public/products/"+files[j]),
    {contentType:"image/webp",upsert:true});
  if (error) throw error;
}));
console.log("213 fixture products, 171 local images");
