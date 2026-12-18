import { redirect } from "next/navigation";
import { getAdminCatalogue } from "@/lib/catalogue/admin";
import { getAdminSnapshot, getAdminZones, getRecentActivity, getRecentStockActivity, readTile } from "@/lib/admin/orders";
import { getSyncOverview } from "@/lib/sheets/status";
import { currentStaff } from "@/lib/admin/authorize";
import { can } from "@/lib/admin/permissions";
import { AdminOverview } from "@/components/admin/AdminOverview";

export const metadata = { title: "Overview" };

async function stockHealth() {
  const { products } = await getAdminCatalogue();
  const stock = { available: 0, low: 0, out: 0, missing: 0 };
  for (const product of products) {
    if (product.lifecycle === "archived") continue;
    if (product.available <= 0) stock.out++;
    else if (product.available <= product.lowStockThreshold) stock.low++;
    else stock.available++;
    if (product.missingImage) stock.missing++;
  }
  return stock;
}

export default async function AdminHomePage({ searchParams }: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const staff = await currentStaff();
  if (!staff || !can(staff.role, "orders.view")) redirect("/admin/sign-in");
  const { role } = staff;
  const products = can(role, "products.view");
  const [snapshot, stock, stockActivity, events, zones, sync, params] = await Promise.all([
    readTile(() => getAdminSnapshot(can(role, "analytics.view"))),
    products ? readTile(stockHealth) : null,
    products ? readTile(() => getRecentStockActivity(3)) : null,
    readTile(() => getRecentActivity(12)),
    can(role, "delivery.manage") ? readTile(getAdminZones) : null,
    can(role, "catalogue.sync") ? readTile(getSyncOverview) : null,
    searchParams,
  ]);
  return <AdminOverview name={staff.name} role={role} locale={params.lang === "sw" ? "sw" : "en"}
    snapshot={snapshot ?? { counts: null, todayOrders: null, recent: null, sales: null }} stock={stock} stockActivity={stockActivity} events={events}
    zones={zones} sync={sync} now={new Date().toISOString()} />;
}
