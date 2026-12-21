import "server-only";
import { z } from "zod";
import { rhythmControls, rhythmLanes } from "@/components/admin/regular-customers/config";
import { parseList, type ListLoader, type PageResult } from "@/components/admin/toolbar/model";
import { getServerSupabase } from "@/lib/supabase/server";
import { authorize } from "./authorize";
import { checkRhythmCustomer, parseRhythmSummary, rhythmCustomer, rhythmLane, type RhythmSummary } from "./customer-rhythm-model";
import { count, listHeaders as headers, parsePaged } from "./list-page";
import { adminCopy } from "./locale";

const row = rhythmCustomer.extend({ lane: z.enum(rhythmLanes) });
const extra = z.object({ regulars: count, counts: z.record(z.enum(rhythmLanes), count) });
export type RhythmRow = z.infer<typeof row>;
type Extra = RhythmSummary & z.infer<typeof extra>;
export type RhythmPage = PageResult<RhythmRow> & Extra;

class Forbidden extends Error {}

export const rhythmLoader: ListLoader<RhythmRow, Extra> = async request => {
  const { q, selected, sort, page, per, view, column } = request;
  const db = await getServerSupabase();
  const { data, error } = await db.rpc("jojo_customer_rhythm_page", {
    p_q: q, p_lanes: selected.timing ?? [], p_sort: sort, p_page: page, p_per: per, p_view: view, p_column: column,
  });
  if (error?.code === "42501") throw new Forbidden();
  if (error) throw error;
  const summary = parseRhythmSummary(data);
  const result = parsePaged<RhythmRow>(data, request, row, rhythmLanes);
  // S8's own consistency checks, plus the lane each row was placed in.
  for (const customer of [...result.rows, ...Object.values(result.columns).flatMap(c => c.rows)]) {
    checkRhythmCustomer(customer, summary);
    if (rhythmLane(customer) !== customer.lane) throw Error("Inconsistent lane");
  }
  for (const [lane, group] of Object.entries(result.columns)) {
    if (group.rows.some(customer => customer.lane !== lane)) throw Error("Row in the wrong column");
  }
  return { ...summary, ...extra.parse(data), ...result };
};

export async function rhythmRecords(request: Request) {
  try {
    const auth = await authorize("analytics.view");
    if (!auth.ok) return new Response(null, { status: auth.reason === "signed_out" ? 401 : 403, headers });
    const controls = rhythmControls(await adminCopy());
    const params = new URL(request.url).searchParams;
    const state = parseList(params, controls.facets, controls.sorts);
    const column = rhythmLanes.find(id => id === params.get("column"));
    if (params.has("column") && (!column || state.view !== "board")) return new Response(null, { status: 400, headers });
    return Response.json(await rhythmLoader({ ...state, column }), { headers });
  } catch (reason) {
    return new Response(null, { status: reason instanceof Forbidden ? 403 : 503, headers });
  }
}
