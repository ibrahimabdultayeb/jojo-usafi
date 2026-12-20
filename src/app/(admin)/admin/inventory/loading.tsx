import { CatalogueLoading } from "@/components/admin/CatalogueStates";
import { RouteFallback } from "@/components/admin/motion/Reveal";

export default function Loading() {
  return <RouteFallback><CatalogueLoading /></RouteFallback>;
}
