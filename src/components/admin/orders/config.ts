import type { Dictionary } from "@/lib/i18n";
import { parseOverviewRange } from "@/lib/admin/dashboard-range";
import { STAGE_LABEL, type OrderStage } from "@/lib/admin/model";
import { options } from "../toolbar/model";

export const stages = Object.keys(STAGE_LABEL) as OrderStage[];
export const orderColumns = ["new","confirmed","preparing","out_for_delivery","completed","exceptions"] as const;
export const issueColumns = ["open","resolved"] as const;
export const kinds = ["damaged","wrong_item","missing_item","other"] as const;
const bases = ["placed","paid","completed","failed","cancelled"] as const;

export function orderControls(dict: Dictionary, params: URLSearchParams) {
  const t = dict.adminToolbar;
  const o = dict.admin.orders;
  const sku = params.get("sku");
  const by = bases.find(key => key === params.get("by"));
  const from = params.get("from"), to = params.get("to");
  const dates = from && to && by ? parseOverviewRange({ from,to }) : null;
  const range = by && dates && !dates.invalid ? { by, ...dates.query } : undefined;
  return {
    facets: [
      { key:"stage", label:t.stage, options:stages.map(value => ({ value,label:t[value] })) },
      { key:"payment", label:t.payment, options:[{value:"unpaid",label:t.unpaid},{value:"paid",label:t.paid}] },
      { key:"placed", label:o.placed, options:[{value:"today",label:dict.admin.common.today},{value:"week",label:o.week},{value:"month",label:o.month}] },
      { key:"method", label:t.method, options:[{value:"cash",label:t.cash},{value:"digital",label:t.digital}] },
      // Keep historical and comma-containing zones in shared URLs, even before counts arrive.
      { key:"zone", label:t.zone, options:options(params.getAll("zone")) },
    ],
    sorts:[{value:"newest",label:t.newest},{value:"oldest",label:t.oldest},{value:"total",label:t.total}],
    scopes:[
      ...range ? [{ label:t[range.by] + " · " + from + " – " + to + " (EAT)", keys:["by","from","to"] }] : [],
      ...sku ? [{ label:sku, keys:["sku"] }] : [],
    ],
    filters:{ ...range, ...sku ? { sku } : {} },
    columns:orderColumns.map(id => ({ id,title:id === "exceptions" ? o.exceptions : id === "new" ? o.newColumn : t[id] })),
  };
}

export function issueControls(dict: Dictionary) {
  const t = dict.adminToolbar;
  return {
    facets:[{ key:"filter", label:t.kind, options:kinds.map(value => ({ value,label:t[value] })) }],
    sorts:[{value:"oldest",label:t.oldest},{value:"newest",label:t.newest}],
    columns:issueColumns.map(id => ({ id,title:dict.admin.issues[id] })),
    filters:{ labels:Object.fromEntries(kinds.map(key => [key,t[key]])) },
  };
}
