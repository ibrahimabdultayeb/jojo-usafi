import { catalogueRecords } from "@/lib/admin/catalogue-page";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return catalogueRecords(request, "inventory");
}
