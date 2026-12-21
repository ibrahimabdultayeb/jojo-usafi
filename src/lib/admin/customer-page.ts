import "server-only";
import { z } from "zod";
import { customerControls, customerLanes } from "@/components/admin/customers/config";
import { parseList, type ListLoader, type PageResult } from "@/components/admin/toolbar/model";
import { getServerSupabase } from "@/lib/supabase/server";
import { authorize } from "./authorize";
import { count, listHeaders as headers, parsePaged } from "./list-page";
import { adminCopy } from "./locale";
import { can } from "./permissions";

const card = z.object({
  id: z.uuid(), name: z.string().min(1), phone: z.string(), orders: count,
  lastOrder: z.iso.datetime({ offset: true }).nullable(), demo: z.boolean(),
});
// Strict shapes: a money field in an order-staff response fails the request.
const shapes = (finance: boolean, board: boolean) => {
  const base = finance ? card.extend({ spendTzs: count }) : card;
  return (board ? base.extend({
    status: z.enum(["due", "overdue", "later", "unknown"]).nullable(), dueDate: z.iso.date().nullable(),
    paidOrders: z.int().positive(), paidLast: z.iso.datetime({ offset: true }),
  }) : base).strict();
};
const summary = z.object({ all: count, outside: count });

export type CustomerCard = z.infer<typeof card> & {
  spendTzs?: number; status?: "due" | "overdue" | "later" | "unknown" | null; dueDate?: string | null;
  /** Board only: S8's paid, completed orders and the last completion. */
  paidOrders?: number; paidLast?: string;
};
export type CustomersPage = PageResult<CustomerCard> & z.infer<typeof summary>;

export function customerLoader(finance: boolean): ListLoader<CustomerCard, z.infer<typeof summary>> {
  return async request => {
    const { q, selected, sort, page, per, view, column } = request;
    if (view === "board" && !finance) throw Error("Board is for Owner and Manager");
    const db = await getServerSupabase();
    const { data, error } = await db.rpc("jojo_customer_page", {
      p_q: q, p_groups: selected.filter ?? [], p_sort: sort, p_page: page, p_per: per,
      p_view: view, p_column: column,
    });
    if (error) throw error;
    const result = parsePaged<CustomerCard>(data, request, shapes(finance, view === "board"), customerLanes);
    return { ...result, ...summary.parse(data) };
  };
}

export async function customerRecords(request: Request) {
  try {
    const auth = await authorize("customers.view");
    if (!auth.ok) return new Response(null, { status: auth.reason === "signed_out" ? 401 : 403, headers });
    const finance = can(auth.staff.role, "analytics.view");
    const controls = customerControls(await adminCopy());
    const params = new URL(request.url).searchParams;
    const state = parseList(params, controls.facets, controls.sorts);
    const column = customerLanes.find(id => id === params.get("column"));
    if (params.has("column") && (!column || state.view !== "board")) return new Response(null, { status: 400, headers });
    if (state.view === "board" && !finance) return new Response(null, { status: 403, headers });
    return Response.json(await customerLoader(finance)({ ...state, column }), { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
