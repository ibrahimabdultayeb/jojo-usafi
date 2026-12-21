import { orderRecords } from "@/lib/admin/order-page";

export const dynamic = "force-dynamic";
export function GET(request:Request) {
  return orderRecords(request,false);
}
