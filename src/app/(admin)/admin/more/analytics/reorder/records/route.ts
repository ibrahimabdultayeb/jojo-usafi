import { authorize } from "@/lib/admin/authorize";
import { adminCopy } from "@/lib/admin/locale";
import { can } from "@/lib/admin/permissions";
import { forecastLoader } from "@/lib/admin/forecast-page";
import { reorderControls, stages } from "@/components/admin/reorder/config";
import { parseList } from "@/components/admin/toolbar/model";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control":"private, no-store" };

export async function GET(request:Request) {
  try {
    const auth = await authorize("orders.view");
    if (!auth.ok) return new Response(null,{status:auth.reason === "signed_out" ? 401 : 403,headers});
    const manage = can(auth.staff.role,"products.editStock");
    const { facets, sorts } = reorderControls(await adminCopy(),manage);
    const params = new URL(request.url).searchParams;
    const state = parseList(params,facets,sorts);
    const column = stages.find(id => id === params.get("column"));
    if (params.has("column") && (!column || state.view !== "board")) return new Response(null,{status:400,headers});
    const result = await forecastLoader(manage)({ ...state, column });
    return Response.json(result,{headers});
  } catch {
    return new Response(null,{status:503,headers});
  }
}
