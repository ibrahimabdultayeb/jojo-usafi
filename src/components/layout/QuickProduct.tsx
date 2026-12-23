import { ProductPhoto } from "@/components/product/ProductPhoto";
import { CardStepper } from "@/components/product/AddToCartControl";
import Link from "@/components/ui/LoadingLink";
import { cartQuantityLimit } from "@/lib/cart-lines";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { fullProductNameWith } from "@/lib/catalogue/format";
import type { Product } from "@/lib/catalogue/types";
import { NavPrice } from "./NavPrice";
import { useLocale } from "@/lib/i18n/client";

// The catalogue keeps scents in the product name. Preserve unknown names whole.
const typeAndScent = /^(Multipurpose Detergent|Dishwashing Liquid|Floor Disinfectant|Toilet Cleaner|Liquid Laundry Detergent|Fabric Softener|Bleach|Handwash|Shower Gel|Hand Sanitizer)\s+(.+)$/;

export function QuickProduct({ product, visit, added }: {
  product: Product;
  visit: () => void;
  added: () => void;
}) {
  const { path, t } = useLocale();
  const { brandsById } = useCatalogue();
  const brand = brandsById.get(product.brandId);
  const name = fullProductNameWith(product, brand);
  const parts = product.variant ? null : typeAndScent.exec(product.family);
  const limit = cartQuantityLimit(product);
  return (
    <div className="quick-product">
      <Link href={path("/product/" + product.slug)} onClick={visit}>
        <span className="nav-photo h-14 w-12 shrink-0"><ProductPhoto product={product} alt="" size="thumb" /></span>
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <strong className="block">{brand?.name} {parts?.[2] ?? product.variant}</strong>
          <span className="block">{parts?.[1] ?? product.family} · {product.packSize}</span>
        </span>
        <NavPrice amount={product.price} />
      </Link>
      {limit ? (
        <CardStepper product={product} name={name} t={t} className="quick-buy" onAdd={added} />
      ) : (
        <span className="quick-buy max-w-28 text-right font-bold text-slate-700">{t.product.outOfStock}</span>
      )}
    </div>
  );
}
