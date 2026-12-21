import { rhythmRecords } from "@/lib/admin/customer-rhythm-page";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return rhythmRecords(request);
}
