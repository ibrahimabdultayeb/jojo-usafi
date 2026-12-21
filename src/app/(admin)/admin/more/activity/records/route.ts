import { activityRecords } from "@/lib/admin/activity-page";

export const dynamic = "force-dynamic";
export function GET(request: Request) {
  return activityRecords(request);
}
