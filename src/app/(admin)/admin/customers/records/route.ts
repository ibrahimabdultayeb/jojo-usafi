import { customerRecords } from "@/lib/admin/customer-page";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return customerRecords(request);
}
