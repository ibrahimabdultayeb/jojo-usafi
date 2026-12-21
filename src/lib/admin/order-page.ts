import "server-only";
import { z } from "zod";
import { authorize } from "./authorize";
import { adminCopy } from "./locale";
import { shopDayStart } from "./format";
import { can } from "./permissions";
import { getServerSupabase } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";
import { issueColumns, issueControls, kinds, orderColumns, orderControls, stages } from "@/components/admin/orders/config";
import { pageRange, parseList, type ListLoader, type PageRequest, type PageResult } from "@/components/admin/toolbar/model";

const count = z.int().nonnegative();
const date = z.iso.datetime({ offset:true });
const identity = z.object({ id:z.uuid(), number:z.string(), name:z.string(), zone:z.string(), channel:z.string() });
const order = identity.extend({
  stage:z.enum(stages), placed:date, total:count, phone:z.string(), items:count,
  stockReservationReleased:z.boolean(), paid:z.boolean(), cash:z.boolean(),
});
const issue = identity.extend({
  orderId:z.uuid(), kind:z.enum(kinds), message:z.string(), status:z.enum(issueColumns), at:date, total:count.optional(),
});
const summary = z.object({
  all:count, zones:z.array(z.string()), oldest:z.uuid().nullable(), awaiting:z.boolean(),
  counts:z.partialRecord(z.enum(stages),count),
});
export type OrderRow = z.infer<typeof order>;
export type IssueRow = z.infer<typeof issue>;
export type OrdersPage = PageResult<OrderRow> & z.infer<typeof summary>;
export type IssuesPage = PageResult<IssueRow>;

function parsePage<Row>(raw:unknown, request:PageRequest, schema:z.ZodType<Row>, ids:readonly string[]): PageResult<Row> {
  const rows = z.array(schema);
  const result = z.object({ total:count, page:z.int().positive(), rows,
    columns:z.record(z.string(),z.object({total:count,rows})) }).parse(raw);
  const { view, per, page, column } = request;
  const board = view === "board";
  const expected = board ? column ? [column] : ids : [];
  const limit = column ? result.columns[column].total : result.total;
  const bounds = pageRange(limit,board && !column ? 1 : page,per);
  if (result.page !== bounds.page || result.rows.length !== (board ? 0 : Math.min(per,limit-(bounds.page-1)*per))
      || Object.keys(result.columns).length !== expected.length) throw Error("Incomplete page");
  let sum = 0;
  for (const id of expected) {
    const group = result.columns[id];
    if (!group || group.rows.length !== Math.min(per,group.total-(bounds.page-1)*per)) throw Error("Incomplete column");
    sum += group.total;
  }
  if (board && !column && sum !== result.total) throw Error("Inconsistent totals");
  return result;
}

async function read(request:PageRequest, issues:boolean, extra:Record<string,Json>) {
  const { q,selected,sort,page,per,view,column } = request;
  const filters:Record<string,Json> = { q,...extra };
  for (const [key,values] of Object.entries(selected)) if (values.length && key !== "placed") filters[key] = values;
  const placed = selected.placed;
  if (placed?.length) {
    const offset = placed.includes("month") ? 29 : placed.includes("week") ? 6 : 0;
    filters.since = new Date(Date.parse(shopDayStart())-offset*86400000).toISOString();
  }
  const db = await getServerSupabase();
  const { data,error } = await db.rpc("jojo_order_page",{
    p_issues:issues,p_filters:filters,p_sort:sort,p_page:page,p_per:per,p_view:view,p_column:column,
  });
  if (error) throw error;
  return data;
}

function orderLoader(filters:Record<string,Json>): ListLoader<OrderRow,z.infer<typeof summary>> {
  return async request => {
    const raw = await read(request,false,filters);
    const info = summary.parse(raw);
    const page = parsePage(raw,request,order,orderColumns);
    const selected = request.selected.stage;
    const total = stages.reduce((n,stage) => n + (!selected.length || selected.includes(stage) ? info.counts[stage] ?? 0 : 0),0);
    if (total !== page.total || total > info.all) throw Error("Inconsistent stage totals");
    return { ...info,...page };
  };
}

function issueLoader(filters:Record<string,Json>, finance:boolean): ListLoader<IssueRow> {
  return async request => {
    const schema = finance ? issue.extend({total:count}) : issue.omit({total:true});
    return parsePage<IssueRow>(await read(request,true,filters),request,schema,issueColumns);
  };
}

const headers = { "Cache-Control":"private, no-store" };
export async function orderRecords(request:Request, issues:boolean) {
  try {
    const auth = await authorize("orders.view");
    if (!auth.ok) return new Response(null,{status:auth.reason === "signed_out" ? 401 : 403,headers});
    const params = new URL(request.url).searchParams;
    const dict = await adminCopy();
    const controls = issues ? issueControls(dict) : orderControls(dict,params);
    const state = parseList(params,controls.facets,controls.sorts);
    const column = controls.columns.find(c => c.id === params.get("column"))?.id;
    if (params.has("column") && (!column || state.view !== "board")) return new Response(null,{status:400,headers});
    const load = issues ? issueLoader(controls.filters,can(auth.staff.role,"analytics.view")) : orderLoader(controls.filters);
    return Response.json(await load({...state,column}),{headers});
  } catch {
    return new Response(null,{status:503,headers});
  }
}
