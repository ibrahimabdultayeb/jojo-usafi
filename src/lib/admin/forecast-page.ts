import "server-only";
import { z } from "zod";
import { stages } from "@/components/admin/reorder/config";
import { pageRange, type ListLoader, type PageResult } from "@/components/admin/toolbar/model";
import { getServerSupabase } from "@/lib/supabase/server";
import { parseForecast, type Forecast, type ForecastRow } from "./stock-forecast";

const count = z.int().nonnegative();
const envelope = z.object({
  total:count, page:z.int().positive(), counts:z.record(z.enum(stages),count),
  columns:z.partialRecord(z.enum(stages),z.array(z.unknown())),
});
const management = z.object({ slowCount:count, slowValue:count.nullable() });
type Summary = { slowCount?: number; slowValue?: number | null };
export type ForecastPage = PageResult<ForecastRow> & Forecast & Summary;

export function forecastLoader(manage:boolean): ListLoader<ForecastRow, Forecast & Summary> {
  return async ({q,selected,sort,per,page,view,column}) => {
    const db = await getServerSupabase();
    const { data, error } = await db.rpc("jojo_stock_forecast_page", {
      p_q:q.trim(), p_stages:selected.urgency, p_sort:sort, p_page:page, p_per:per,
      p_view:view, p_column:column, p_slow:manage && !!selected.filter?.includes("slow"),
    });
    if (error) throw error;
    const meta = envelope.parse(data);
    const forecast = parseForecast(data,manage);
    const single = column ? z.enum(stages).parse(column) : null;
    const expected = pageRange(single ? meta.counts[single] : meta.total, single || view === "list" ? page : 1, per);
    if (meta.total !== Object.values(meta.counts).reduce((a,b) => a+b,0) || meta.page !== expected.page ||
        forecast.rows.length !== (view === "board" ? 0 : expected.to - expected.from + Number(meta.total > 0))) {
      throw Error("Incomplete forecast page");
    }
    const columns: ForecastPage["columns"] = {};
    if (view === "board") {
      for (const id of single ? [single] : stages) {
        const rows = parseForecast({ ...forecast, rows:meta.columns[id] },manage).rows;
        const total = meta.counts[id];
        if (rows.length !== Math.min(per,total-(meta.page-1)*per)) throw Error("Incomplete forecast column");
        columns[id] = { rows, total };
      }
    }
    return { ...forecast, total:meta.total, page:meta.page, columns,
      ...(manage ? management.parse(data) : {}) };
  };
}
