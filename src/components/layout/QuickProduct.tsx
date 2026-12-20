import { ProductPhoto } from "@/components/product/ProductPhoto";
import { Icon } from "@/components/ui/Icon";
import Link from "@/components/ui/LoadingLink";
import { useCart } from "@/lib/cart";
import { cartQuantityLimit } from "@/lib/cart-lines";
import { useCatalogue } from "@/lib/catalogue/CatalogueContext";
import { fullProductNameWith, productName } from "@/lib/catalogue/format";
import type { Product } from "@/lib/catalogue/types";
import { formatPrice } from "@/lib/format";
import { fill } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";

/**
 * One search result / drawer suggestion (phones and tablets only).
 * The name wraps without a clamp; size and price keep their own lines under it,
 * left-aligned with the name. Once the product is in the cart a solid
 * "✓ 2 In Cart" badge sits beside the price, so the quantity reads at a glance
 * without narrowing the name (a wider stepper would clip two-line scent names).
 */
export function QuickProduct({ product, visit, added }: {
  product: Product;
  visit: () => void;
  added: () => void;
}) {
  const { path, t } = useLocale();
  const { brandsById } = useCatalogue();
  const { add, quantityOf } = useCart();
  const brand = brandsById.get(product.brandId);
  const name = fullProductNameWith(product, brand);
  const count = quantityOf(product.sku);
  const limit = cartQuantityLimit(product);
  const full = count >= limit;
  return (
    <div className="quick-product flex min-h-16 items-center gap-2 border-b border-slate-100 text-sm">
      <Link href={path("/product/" + product.slug)} onClick={visit}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-xl py-1.5">
        <span className="size-11 shrink-0"><ProductPhoto product={product} alt="" size="thumb" /></span>
        <span className="block min-w-0 leading-[18px]">
          <span className="block [overflow-wrap:anywhere] font-bold text-slate-900">{brand?.name} {productName(product)}</span>
          <span className="block font-semibold text-slate-700">{product.packSize}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <strong className="text-[15px] leading-5 font-black text-slate-950 tabular-nums">{formatPrice(product.price)}</strong>
            {/* Always mounted so the first add is announced too. */}
            <span aria-live="polite" className={count ? "inline-flex" : "sr-only"}>
              {count > 0 && <span key={count} data-qa="in-cart"
                className="cart-count-feedback inline-flex h-6 items-center gap-1 rounded-full bg-brand-700 px-2 text-xs font-black whitespace-nowrap text-white">
                <Icon name="check" className="size-3.5" />
                {fill(t.mobileNav.inCart, { count })}
              </span>}
            </span>
          </span>
        </span>
      </Link>
      {!limit ? <span className="max-w-20 font-bold text-slate-700">{t.product.outOfStock}</span> :
        <button type="button" disabled={full}
          aria-label={count ? fill(t.product.increaseAria, { name }) + ", " + fill(t.product.quantityStatus, { name, count })
            : fill(t.product.addAria, { name })}
          onClick={() => { add(product.sku); added(); }}
          className={"grid size-11 shrink-0 place-items-center rounded-full bg-brand-700 text-white disabled:bg-slate-600" +
            (count ? " ring-2 ring-brand-200 ring-offset-1" : "")}>
          <Icon name={full ? "check" : "plus"} className="size-5" />
        </button>}
    </div>
  );
}
