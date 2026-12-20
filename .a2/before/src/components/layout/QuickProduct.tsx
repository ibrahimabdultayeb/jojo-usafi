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
  return (
    <div className="quick-product flex min-h-16 items-center gap-2 border-b border-slate-100 text-sm">
      <Link href={path("/product/" + product.slug)} onClick={visit}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-xl py-1">
        <span className="size-11 shrink-0"><ProductPhoto product={product} alt="" size="thumb" /></span>
        <span className="min-w-0 leading-[18px]">
          <span className="line-clamp-2 font-bold">{brand?.name} {productName(product)}</span>
          <span className="font-medium text-slate-600">{product.packSize} · </span>
          <strong>{formatPrice(product.price)}</strong>
        </span>
      </Link>
      {!limit ? <span className="max-w-20 font-bold text-slate-600">{t.product.outOfStock}</span> :
        <button type="button" disabled={count >= limit}
          aria-label={fill(t.product.addAria, { name }) + ", " + fill(t.product.quantityStatus, { name, count })}
          onClick={() => { add(product.sku); added(); }}
          className="relative grid size-11 shrink-0 place-items-center rounded-full bg-brand-700 text-white disabled:bg-slate-600">
          <Icon name={count >= limit ? "check" : "plus"} className="size-5" />
          <span aria-live="polite" className="absolute -top-1 -right-1 rounded-full bg-slate-900 px-1 font-bold">
            {count || null}
          </span>
        </button>}
    </div>
  );
}
