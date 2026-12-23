"use client";

import { useState } from "react";
import { AddToCartControl, CardStepper } from "@/components/product/AddToCartControl";
import { Price } from "@/components/product/Price";
import { useBrand } from "@/lib/catalogue/CatalogueContext";
import { fullProductNameWith } from "@/lib/catalogue/format";
import type { Product } from "@/lib/catalogue/types";
import { useLocale } from "@/lib/i18n/client";

/** Isolated integration examples. No search history or real drawer actions. */
export function StepperExamples({ product }: { product: Product }) {
  const { t } = useLocale();
  const name = fullProductNameWith(product, useBrand(product.brandId));
  const [adds, setAdds] = useState(0);
  return (
    <section data-reuse="" className="grid max-w-sm gap-3">
      <h2>Shared control examples</h2>
      <p>{name}</p>
      <div className="flex items-center justify-between gap-2">
        Search
        <div className="w-[104px]">
          <CardStepper product={product} name={name} t={t} onAdd={() => setAdds(n => n + 1)} />
        </div>
      </div>
      <small data-adds={adds}>Search callback count · {adds}</small>
      <div className="flex items-center justify-between gap-2">
        Cart suggestion
        <CardStepper product={product} name={name} t={t} />
      </div>
      <div className="showroom-shelf-price">
        <Price amount={product.price} />
        <AddToCartControl product={product} />
      </div>
    </section>
  );
}
