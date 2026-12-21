import "server-only";
import { z } from "zod";
import { activityControls, activitySources } from "@/components/admin/activity/config";
import { parseList, type ListLoader, type PageResult } from "@/components/admin/toolbar/model";
import { getDictionary, type Locale } from "@/lib/i18n";
import { getServerSupabase } from "@/lib/supabase/server";
import type { Json } from "@/lib/supabase/database.types";
import { auditChanges, SUBJECT_KEY } from "./audit-activity";
import { authorize } from "./authorize";
import { count, listHeaders as headers, parsePaged } from "./list-page";
import { adminLocale } from "./locale";
import { ARRIVED_KEY, EVENT_LABEL, SUMMARY_IS_HUMAN } from "./orders";
import { can } from "./permissions";

/** Every recorded form of a camelCase dictionary key: "productMediaUpload" -> "product.media_upload", ... */
export function recordedActions(key: string) {
  return key.split(/(?=[A-Z])/).reduce<string[]>((forms, part, i) => i === 0 ? [part]
    : forms.flatMap(form => [form + "." + part.toLowerCase(), form + "_" + part.toLowerCase()]), []);
}

/**
 * The words the screen shows, for jojo_activity_page to build each sentence with.
 * Mirrors sentenceFor/actorFor (orders.ts) and actionLabel/subjectLabel (audit-activity.ts).
 */
export function activityLabels(locale: Locale) {
  const dict = getDictionary(locale);
  const h = dict.admin.history;
  const a = dict.admin.activity;
  const stock = a.stock.split(/(\{\w+\})/).filter(Boolean).map(part => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    return key && ["name", "reason", "delta", "reserved"].includes(key) ? { v: key } : { t: part };
  });
  const goals: Record<string, string> = {};
  for (const [metric, name] of Object.entries(dict.adminProgress.metrics)) {
    if (!name) continue;
    for (const period of ["week", "month"] as const) goals[metric + "/" + period] = name + " · " + dict.adminGoals[period];
  }
  return {
    sentAgain: h.sentAgain, updated: h.updated, website: h.website, system: a.systemActor, product: "Product",
    human: [...SUMMARY_IS_HUMAN],
    arrived: Object.fromEntries(Object.entries(ARRIVED_KEY).map(([state, key]) => [state, h[key]])),
    kinds: Object.fromEntries(Object.keys(EVENT_LABEL).map(kind => [kind, h[kind as keyof typeof h]])),
    stock,
    actions: locale === "en" ? {} : Object.fromEntries(Object.entries(a.actions)
      .flatMap(([key, label]) => recordedActions(key).map(action => [action, label]))),
    subjects: locale === "en" ? {} : Object.fromEntries(Object.entries(SUBJECT_KEY).map(([raw, key]) => [raw, a.subjects[key]])),
    goals,
  };
}

const stamp = z.iso.datetime({ offset: true });
const raw = z.object({
  key: z.string(), source: z.enum(activitySources), at: stamp, text: z.string(), by: z.string(),
  orderId: z.uuid().optional(), sku: z.string().optional(), entity: z.string().optional(),
  entityKey: z.string().optional(), fields: z.array(z.string()).optional(),
  audit: z.literal(true).optional(), before: z.unknown().optional(), after: z.unknown().optional(),
});
const extra = z.object({ all: count, actors: z.array(z.string()) });
export type ActivityEntry = {
  key: string; source: typeof activitySources[number]; at: string; text: string; by: string;
  href?: string; changes: ReturnType<typeof auditChanges> | null;
};
type Extra = z.infer<typeof extra>;
export type ActivityPage = PageResult<ActivityEntry> & Extra;

function entry(row: z.infer<typeof raw>, locale: Locale): ActivityEntry {
  const href = row.source === "orders" ? row.orderId && "/admin/orders/" + row.orderId
    : row.source === "inventory" ? "/admin/products/" + encodeURIComponent(row.sku ?? "")
    : row.entityKey && ["products", "product_media"].includes(row.entity ?? "") ? "/admin/products/" + encodeURIComponent(row.entityKey) : undefined;
  return {
    key: row.key, source: row.source, at: row.at, text: row.text, by: row.by,
    ...(href ? { href } : {}),
    changes: row.audit ? auditChanges(row.fields ?? null, (row.before ?? null) as Json, (row.after ?? null) as Json, locale) : null,
  };
}

export function activityLoader(locale: Locale, catalogue: boolean): ListLoader<ActivityEntry, Extra> {
  return async request => {
    const { q, selected, sort, page, per } = request;
    const sources = selected.filter ?? [];
    if (!catalogue && sources.length) throw Error("Event types are for Owner and Manager");
    const db = await getServerSupabase();
    const { data, error } = await db.rpc("jojo_activity_page", {
      p_labels: activityLabels(locale) as unknown as Json, p_q: q, p_sources: sources,
      p_actors: selected.actor ?? [], p_sort: sort, p_page: page, p_per: per,
    });
    if (error) throw error;
    const result = parsePaged(data, { ...request, view: "list", column: undefined }, raw, []);
    const info = extra.parse(data);
    if (!catalogue && result.rows.some(row => row.source !== "orders")) throw Error("Restricted source");
    return { ...result, ...info, rows: result.rows.map(row => entry(row, locale)), columns: {} };
  };
}

export async function activityRecords(request: Request) {
  try {
    const auth = await authorize("orders.view");
    if (!auth.ok) return new Response(null, { status: auth.reason === "signed_out" ? 401 : 403, headers });
    const catalogue = can(auth.staff.role, "products.view");
    const locale = await adminLocale();
    const params = new URL(request.url).searchParams;
    const actors = params.getAll("actor");
    if (actors.length > 50 || actors.some(name => name.length > 200) || params.has("column")) {
      return new Response(null, { status: 400, headers });
    }
    const controls = activityControls(getDictionary(locale), catalogue, actors);
    const state = parseList(params, controls.facets, controls.sorts);
    return Response.json(await activityLoader(locale, catalogue)({ ...state, view: "list" }), { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
