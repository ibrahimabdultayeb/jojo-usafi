import { AdminRouteSkeleton } from "@/components/admin/AdminState";
import { CatalogueLoading } from "@/components/admin/CatalogueStates";

export default function Loading() {
  return <AdminRouteSkeleton shape="cards"><CatalogueLoading/></AdminRouteSkeleton>;
}
