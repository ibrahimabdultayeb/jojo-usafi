import { ProductPhoto } from "@/components/product/ProductPhoto";
import { Icon } from "@/components/ui/Icon";
import Link from "@/components/ui/LoadingLink";
import { useCart } from "@/lib/cart";
import { cartQuantityLimit } from "@/lib/cart-lines";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { fullProductNameWith } from "@/lib/catalogue/format";
import type { Product } from "@/lib/catalogue/types";
import { NavPrice } from "./NavPrice";
import { fill } from "@/lib/i18n";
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
  const { add, quantityOf } = useCart(product);
  const brand = brandsById.get(product.brandId);
  const name = fullProductNameWith(product, brand);
  const parts = product.variant ? null : typeAndScent.exec(product.family);
  const count = quantityOf(product.sku);
  const limit = cartQuantityLimit(product);
  const full = count >= limit;
  return (
    <div className="quick-product">
      <Link href={path("/product/" + product.slug)} onClick={visit}>
        <span className="nav-photo h-14 w-12 shrink-0"><ProductPhoto product={product} alt="" size="thumb" /></span>
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <strong className="block truncate">{brand?.name} {parts?.[2] ?? product.variant}</strong>
          <span className="block">{parts?.[1] ?? product.family} · {product.packSize}</span>
          <span aria-live="polite" className={count ? "block" : "sr-only"}>
            {count > 0 && <strong key={count} data-qa="in-cart" className="cart-count-feedback">
              {fill(t.mobileNav.inCart, { count })}
            </strong>}
          </span>
        </span>
        <NavPrice amount={product.price} />
      </Link>
      {!limit ? <span className="max-w-20 font-bold text-slate-700">{t.product.outOfStock}</span> :
        <button type="button" disabled={full}
          aria-label={count ? fill(t.product.increaseAria, { name }) + ", " + fill(t.product.quantityStatus, { name, count })
            : fill(t.product.addAria, { name })}
          onClick={() => { add(product.sku); added(); }}
          className="grid size-11 shrink-0 place-items-center rounded-full disabled:opacity-50">
          <Icon name={full ? "check" : "plus"} className="size-5" />
        </button>}
    </div>
  );
}
