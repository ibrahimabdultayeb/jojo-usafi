import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const snapshot = JSON.parse(fs.readFileSync("docs/qa/ADM-01/live-schema.json","utf8").replace(/^\uFEFF/,"")).schema as {
  functions: {name:string;args:string;authenticated_can_run:boolean;service_can_run:boolean}[];
  tables: {table:string;columns:string[];authenticated_table_privileges:string[]}[];
};
// ADM-01 remains historical evidence; overlay the locally verified ADM-04 tables.
const noteSchema = JSON.parse(fs.readFileSync("docs/qa/ADM-04/schema.json", "utf8"));
for (const table of noteSchema.tables) {
  snapshot.tables = snapshot.tables.filter(t => t.table !== table.table);
  snapshot.tables.push(table);
}
// Local AUDIT2-C overlay. Leave the historical hosted snapshot unchanged.
const contactSql = fs.readFileSync("supabase/migrations/20261219090000_contact_and_order_issues.sql", "utf8").replaceAll("\r\n", "\n");
const issueColumns = contactSql.split("create table public.order_issues (")[1].split("\n);")[0]
  .trim().split("\n").map(line => line.trim().split(" ")[0]).filter(column => column !== "check");
snapshot.tables.push({ table: "order_issues", columns: issueColumns, authenticated_table_privileges: ["SELECT"] });
snapshot.tables.find(t => t.table === "product_content")!.columns.push(
  ...Array.from(contactSql.split("alter table public.shop_settings")[0].matchAll(/add column (\w+) text/g), match => match[1]));
snapshot.tables.find(t => t.table === "shop_settings")!.columns.push(
  ...Array.from(contactSql.matchAll(/add column (\w+_url) text/g), match => match[1]));
for (const name of ["jojo_save_social_links", "jojo_report_order_issue"]) {
  const signature = contactSql.split("create function public." + name + "(")[1].split(")")[0];
  const roles = contactSql.split("grant execute on function public." + name + "(")[1].split(";")[0].split(" to ")[1];
  snapshot.functions.push({ name, args: signature, authenticated_can_run: roles.includes("authenticated"), service_can_run: false });
}
// D1 postdates the saved snapshot. Read the pending table and column grant from its migration.
const dashboardSql = fs.readFileSync("supabase/migrations/20261218120000_dashboard.sql", "utf8").replaceAll("\r\n", "\n");
const costColumns = dashboardSql.split("create table public.product_costs (")[1].split("\n);")[0]
  .trim().split("\n").map(line => line.trim().split(" ")[0]);
const costInsert = dashboardSql.match(/grant select, insert \(([^)]+)\)\s+on public\.product_costs to authenticated;/)![1].split(", ");
if (!snapshot.tables.some(t => t.table === "product_costs")) {
  snapshot.tables.push({ table: "product_costs", columns: costColumns, authenticated_table_privileges: ["SELECT"] });
}
// ADM-WEBSITE postdates the saved snapshot. Read its functions from the pending migration.
const websiteSql = fs.readFileSync("supabase/migrations/20261220110000_website_draft_and_logo.sql", "utf8").replaceAll("\r\n", "\n");
snapshot.tables.push({ table: "site_content_drafts", columns: ["id", "content", "edited_by", "edited_by_label", "edited_at"], authenticated_table_privileges: ["SELECT"] });
for (const name of ["jojo_save_website_draft", "jojo_discard_website_draft", "jojo_publish_website_draft", "jojo_set_shop_logo"]) {
  const signature = websiteSql.split("create function public." + name + "(")[1].split(")")[0];
  const roles = websiteSql.split("grant  execute on function public." + name + "(")[1].split(";")[0].split(" to ")[1];
  snapshot.functions.push({ name, args: signature, authenticated_can_run: roles.includes("authenticated"), service_can_run: false });
}
// S2 functions are local until rollout. Verify their signatures and grants
// without modifying the saved hosted snapshot.
const progressSql = fs.readFileSync("supabase/migrations/20261221153951_progress_scorecard.sql", "utf8");
for (const name of ["jojo_progress_weeks", "jojo_progress_days"]) {
  const args = progressSql.split("create function public." + name + "(")[1].split(")")[0];
  snapshot.functions.push({
    name, args, service_can_run: false,
    authenticated_can_run: progressSql.includes("grant execute on function public." + name + "(integer) to authenticated;"),
  });
}
// S13 is a local extension of the historical snapshot.
const speedSql = fs.readFileSync("supabase/migrations/20261222153000_order_speed.sql", "utf8");
snapshot.tables.find(t => t.table === "shop_settings")!.columns.push("opening_hours");
for (const name of ["jojo_order_speed", "jojo_set_opening_hours"]) {
  const args = speedSql.split("create function public." + name + "(")[1].split(")")[0];
  const grant = speedSql.split("grant execute on function ")[1].split(";")[0];
  snapshot.functions.push({
    name, args, service_can_run: grant.includes("service_role"),
    authenticated_can_run: grant.includes("public." + name + "(") && grant.endsWith("to authenticated"),
  });
}
// S9 appends a revision through column grants. Keep the original snapshot untouched.
const goalSql = fs.readFileSync("supabase/migrations/20261222130000_progress_goals.sql", "utf8");
const goalColumns = goalSql.match(/grant select, insert \(([^)]+)\) on public\.progress_goals to authenticated;/)![1];
snapshot.tables.push({ table: "progress_goals", columns: goalColumns.split(", "), authenticated_table_privileges: ["SELECT"] });
snapshot.functions.push({
  name: "jojo_progress_goals",
  args: goalSql.split("create function public.jojo_progress_goals(")[1].split(")")[0],
  authenticated_can_run: goalSql.includes("grant execute on function public.jojo_progress_goals() to authenticated;"),
  service_can_run: goalSql.includes("grant execute on function public.jojo_progress_goals() to service_role;"),
});
// S8 uses an authenticated, role-checked RPC. Keep the hosted snapshot historical.
const rhythmSql = fs.readFileSync("supabase/migrations/20261222100000_customer_rhythm.sql", "utf8");
snapshot.functions.push({
  name: "jojo_customer_rhythm",
  args: rhythmSql.split("create function public.jojo_customer_rhythm(")[1].split(")")[0],
  authenticated_can_run: rhythmSql.includes("grant execute on function public.jojo_customer_rhythm() to authenticated;"),
  service_can_run: rhythmSql.includes("grant execute on function public.jojo_customer_rhythm() to service_role;"),
});
// S5 and S7 postdate the historical schema snapshot. Verify both from their migrations.
const alertsSql = fs.readFileSync("supabase/migrations/20261222090000_overview_alerts.sql", "utf8");
snapshot.functions.push({
  name: "jojo_alerts",
  args: alertsSql.split("create function public.jojo_alerts(")[1].split(")")[0],
  authenticated_can_run: alertsSql.includes("grant execute on function public.jojo_alerts() to authenticated;"),
  service_can_run: false,
});
// S7. Derive both signatures and grants without changing the hosted evidence.
const forecastSql = fs.readFileSync("supabase/migrations/20261221190000_stock_forecast.sql", "utf8");
for (const name of ["jojo_stock_forecast", "jojo_set_stock_forecast"]) {
  const args = forecastSql.split("create function public." + name + "(")[1].split(")")[0];
  const grant = forecastSql.split("grant execute on function public." + name + "(")[1].split(";")[0];
  snapshot.functions.push({
    name, args, service_can_run: grant.includes("service_role"),
    authenticated_can_run: grant.endsWith(" to authenticated"),
  });
}
// Local Products and Inventory reader, pending release.
const catalogueSql = fs.readFileSync("supabase/migrations/20261222180000_catalogue_pages.sql", "utf8");
snapshot.functions.push({
  name: "jojo_catalogue_page",
  args: catalogueSql.split("create function public.jojo_catalogue_page(")[1].split(")")[0],
  authenticated_can_run: catalogueSql.includes("grant execute on function public.jojo_catalogue_page to authenticated;"),
  service_can_run: false,
});
const pagingSql = fs.readFileSync("supabase/migrations/20261222160000_paged_stock_forecast.sql", "utf8");
snapshot.functions.push({
  name: "jojo_stock_forecast_page",
  args: pagingSql.split("create function public.jojo_stock_forecast_page(")[1].split(")")[0],
  authenticated_can_run: pagingSql.includes("grant execute on function public.jojo_stock_forecast_page(text,text[],text,integer,integer,text,text,boolean) to authenticated;"),
  service_can_run: false,
});
const orderPageSql = fs.readFileSync("supabase/migrations/20261222171000_paged_orders.sql", "utf8");
snapshot.functions.push({
  name: "jojo_order_page",
  args: orderPageSql.split("create function public.jojo_order_page(")[1].split(")")[0],
  authenticated_can_run: orderPageSql.includes("grant execute on function public.jojo_order_page(boolean,jsonb,text,integer,integer,text,text) to authenticated;"),
  service_can_run: false,
});
// Local Customers, Regular customers and Activity Log readers, pending release.
for (const [file, name, signature] of [
  ["20261222190000_paged_customers.sql", "jojo_customer_page", "text,text[],text,integer,integer,text,text"],
  ["20261222191000_paged_customer_rhythm.sql", "jojo_customer_rhythm_page", "text,text[],text,integer,integer,text,text"],
  ["20261222192000_paged_activity.sql", "jojo_activity_page", "jsonb,text,text[],text[],text,integer,integer"],
]) {
  const listSql = fs.readFileSync("supabase/migrations/" + file, "utf8");
  snapshot.functions.push({
    name,
    args: listSql.split("create function public." + name + "(")[1].split(") returns")[0],
    authenticated_can_run: listSql.includes("grant execute on function public." + name + "(" + signature + ") to authenticated;"),
    service_can_run: false,
  });
}
// The keyed stock overload is pending rollout. Keep the historical three-argument
// contract intact and check the editor against the migration it will require.
const receiptSql = fs.readFileSync("supabase/migrations/20261221100100_stock_receipt_attempts.sql", "utf8");
snapshot.functions.unshift({
  name: "jojo_add_stock",
  args: receiptSql.split("create function public.jojo_add_stock(")[1].split(")")[0],
  authenticated_can_run: receiptSql.includes("grant execute on function public.jojo_add_stock(uuid, integer, text, uuid) to authenticated;"),
  service_can_run: false,
});
const dispatchSql = fs.readFileSync("supabase/migrations/20261221100000_admin_delivery_and_audit.sql", "utf8");
snapshot.functions.push({
  name: "jojo_dispatch_order",
  args: dispatchSql.split("create function public.jojo_dispatch_order(")[1].split(")")[0],
  service_can_run: dispatchSql.includes("grant execute on function public.jojo_dispatch_order(uuid, uuid, timestamptz) to service_role;"),
  authenticated_can_run: false,
});
// S12 delivery by zone and reason is local until rollout. Derive it from its migration.
const deliverySql = fs.readFileSync("supabase/migrations/20261222140000_delivery_performance.sql", "utf8");
snapshot.functions.push({
  name: "jojo_delivery_performance",
  args: deliverySql.split("create function public.jojo_delivery_performance(")[1].split(")")[0],
  authenticated_can_run: deliverySql.includes("grant execute on function public.jojo_delivery_performance(date, date) to authenticated;"),
  service_can_run: /grant execute on function public\.jojo_delivery_performance\(date, date\) to [^;]*service_role/.test(deliverySql),
});
function files(dir:string):string[]{return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):/\.(ts|tsx)$/.test(e.name)&&!e.name.includes(".test.")?[path.join(dir,e.name)]:[]);}
const paths = [...files("src/lib/admin"),...files("src/lib/sheets"),...files("src/lib/catalogue"),
  ...files("src/app/(admin)"),"src/lib/commerce/actions.ts","src/lib/commerce/checkout.ts","src/lib/commerce/report-issue.ts"];
function tableOf(node:ts.Node):string|undefined{
  if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)){
    if(node.expression.name.text==="from"&&node.arguments[0]&&ts.isStringLiteral(node.arguments[0]))return node.arguments[0].text;
    return tableOf(node.expression.expression);
  }
  return undefined;
}
describe("ADM-01 saved live-schema contract (offline only)",()=>{
  it("matches literal RPC names, supplied argument keys and intended EXECUTE roles",()=>{
    const checked:string[]=[];
    for(const file of paths){
      const source=ts.createSourceFile(file,fs.readFileSync(file,"utf8"),ts.ScriptTarget.Latest,true);
      function visit(n:ts.Node){
        if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==="rpc"&&n.arguments[0]&&ts.isStringLiteral(n.arguments[0])){
          const name=n.arguments[0].text;
          // Explicit pending contract, NOT a claim that the saved live snapshot contains it.
          const pending = name === "jojo_resolve_sheet_conflict" ? {
            name, args: "p_conflict_id uuid, p_choice text, p_expected_value jsonb",
            authenticated_can_run: true, service_can_run: false,
          } : undefined;
          if (pending) expect(fs.readFileSync("supabase/migrations/20261210100000_sheet_conflict_resolve_atomic.sql", "utf8")).toContain("create function public." + name);
          const dashboard = ["jojo_dashboard_summary", "jojo_dashboard_timeseries", "jojo_dashboard_best_sellers"].includes(name);
          // Pending D1 functions are checked against their migration until Lead refreshes the snapshot.
          const d1 = name === "jojo_touch_staff" ? fs.readFileSync("supabase/migrations/20261220100000_admin_activity_and_zones.sql", "utf8") : dashboard ? fs.readFileSync("supabase/migrations/20261218120000_dashboard.sql", "utf8") : "";
          const signature = d1.split("create function public." + name + "(")[1]?.split(")")[0];
          const contract = signature !== undefined ? {
            name, args: signature,
            authenticated_can_run: d1.includes("grant execute on function public." + name + "(")
              && d1.split("grant execute on function public." + name + "(")[1].split(";")[0].endsWith(" to authenticated"),
            service_can_run: false,
          } : undefined;
          const fn=snapshot.functions.find(f=>f.name===name) ?? pending ?? contract;
          expect(fn,file+":"+name).toBeDefined();
          const allowed=new Set(fn!.args.split(",").map(a=>a.trim().split(" ")[0]).filter(Boolean));
          const args=n.arguments[1];
          if(args&&ts.isObjectLiteralExpression(args))for(const p of args.properties){
            if(p.name&&ts.isIdentifier(p.name))expect(allowed.has(p.name.text),file+":"+name+" "+p.name.text).toBe(true);
          }
          const serviceOnly=["jojo_dispatch_order","jojo_advance_order","jojo_cancel_order","jojo_fail_delivery","jojo_amend_order","jojo_place_order_attempt"];
          expect(serviceOnly.includes(name)?fn!.service_can_run:fn!.authenticated_can_run,file+":"+name+" EXECUTE").toBe(true);
          checked.push(name);
        }
        ts.forEachChild(n,visit);
      }visit(source);
    }
    expect(checked).toContain("jojo_add_stock");
    expect(checked).toContain("jojo_claim_first_owner");
    expect(checked).toContain("jojo_advance_order");
  });
  it("matches statically named write columns and rejects direct lifecycle-table writes in admin actions",()=>{
    let checked=0;
    for(const file of paths){
      const source=ts.createSourceFile(file,fs.readFileSync(file,"utf8"),ts.ScriptTarget.Latest,true);
      function visit(n:ts.Node){
        if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&["update","insert","upsert"].includes(n.expression.name.text)){
          const table=tableOf(n.expression.expression);
          if(table){
            const schema=snapshot.tables.find(t=>t.table===table);
            expect(schema,file+":"+table).toBeDefined();
            if (table === "product_costs") expect(n.expression.name.text).toBe("insert");
            let body=n.arguments[0];
            while(body&&(ts.isAsExpression(body)||ts.isParenthesizedExpression(body)))body=body.expression;
            if(body&&ts.isObjectLiteralExpression(body))for(const p of body.properties){
              if(p.name&&(ts.isIdentifier(p.name)||ts.isStringLiteral(p.name))){
                if (table === "order_issues") expect(p.name.text).toBe("status");
                if (table === "product_costs") expect(costInsert).toContain(p.name.text);
                expect(schema!.columns,file+":"+table+"."+p.name.text).toContain(p.name.text);checked++;
              }
            }
            if(file.includes(path.join("lib","admin"))) {
                  expect(["orders","inventory"],file+" direct lifecycle write").not.toContain(table);
                }
          }
        }ts.forEachChild(n,visit);
      }visit(source);
    }
    expect(checked).toBeGreaterThan(50);
  });
  it("records the lifecycle table revocations in the captured schema",()=>{
    expect(snapshot.tables.find(t=>t.table==="orders")!.authenticated_table_privileges).not.toContain("UPDATE");
    const inventory=snapshot.tables.find(t=>t.table==="inventory")!.authenticated_table_privileges;
    for(const op of ["INSERT","UPDATE","DELETE"])expect(inventory).not.toContain(op);
  });
});


// Parse simple PostgREST projections, including nested relationships and aliases.
function checkProjection(table: string, projection: string, label: string) {
  const schema = snapshot.tables.find(t => t.table === table);
  expect(schema, label + ":" + table).toBeDefined();
  let depth = 0, start = 0;
  const parts: string[] = [];
  for (let i=0;i<=projection.length;i++) {
    const c=projection[i];
    if(c==="(")depth++;if(c===")")depth--;
    if(i===projection.length || (c===","&&depth===0)){parts.push(projection.slice(start,i).trim());start=i+1;}
  }
  for(const part of parts.filter(Boolean)){
    const open=part.indexOf("(");
    if(open>=0){
      const relation=part.slice(0,open).trim().split(":").at(-1)!.split("!")[0];
      checkProjection(relation,part.slice(open+1,part.lastIndexOf(")")),label);
    } else {
      const column=part.split(":").at(-1)!.split("::")[0].trim();
      if(column!=="*")expect(schema!.columns,label+":"+table+"."+column).toContain(column);
    }
  }
}
it("matches literal and constant SELECT columns, including nested relation projections",()=>{
  let checked=0;
  for(const file of paths){
    const source=ts.createSourceFile(file,fs.readFileSync(file,"utf8"),ts.ScriptTarget.Latest,true);
    const constants = new Map<string,string>();
    function collect(n:ts.Node){
      if(ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name)&&n.initializer&&(ts.isStringLiteral(n.initializer)||ts.isNoSubstitutionTemplateLiteral(n.initializer)))constants.set(n.name.text,n.initializer.text);
      ts.forEachChild(n,collect);
    }collect(source);
    function visit(n:ts.Node){
      if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==="select"){
        const table=tableOf(n.expression.expression),arg=n.arguments[0];
        const projection=arg&&(ts.isStringLiteral(arg)||ts.isNoSubstitutionTemplateLiteral(arg))?arg.text:arg&&ts.isIdentifier(arg)?constants.get(arg.text):undefined;
        if(table&&projection){checkProjection(table,projection,file);checked++;}
      }ts.forEachChild(n,visit);
    }visit(source);
  }
  expect(checked).toBeGreaterThan(30);
});
