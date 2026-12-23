import Image from "next/image";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { groupFamilies } from "@/lib/catalogue/families";
import { productName } from "@/lib/catalogue/format";
import { getCatalogue } from "@/lib/catalogue/queries";
import { shopParams, type ShopParams } from "@/lib/catalogue/shop-address";
import { shopPage } from "@/lib/catalogue/shop-page";
import { formatAmount } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { ShopPaging } from "@/components/shop/paging/ShopPaging";
import { shopRequest } from "@/components/shop/paging/request";
import styles from "./sample.module.css";

export default async function Page({ searchParams }: { searchParams: Promise<ShopParams> }) {
  if (process.env.NODE_ENV !== "development" ||
      !/^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")) notFound();

  const params = await searchParams;
  const locale = params.lang === "sw" ? "sw" : "en";
  const t = getDictionary(locale);
  const other = shopParams(params);
  other.set("lang", locale === "sw" ? "en" : "sw");
  const [{ query, preferences }, catalogue] = await Promise.all([shopRequest(params), getCatalogue()]);
  const shelf = groupFamilies(catalogue.products);
  // Layout stress case only. Repeat the local cards in memory, never write catalogue rows.
  const sample = params.fixture === "long" && shelf.length
    ? Array.from({ length: 201 }, (_, index) => {
      const original = shelf[index % shelf.length];
      return { ...original, id: "sample-" + index, sizes: original.sizes.map(size => ({ ...size })) };
    })
    : shelf;
  const { families, bestSellerEnd, total, page, pages, from, to, perPage } =
    shopPage(sample, catalogue, query);
  const brands = new Map(catalogue.brands.map(b => [b.id, b.name]));

  return <main lang={locale} className={styles.sample}>
    <header>
      <div>
        <p>{locale === "sw" ? "Mfano wa kurasa" : "Paging sample"}</p>
        <h1>{t.shop.allProducts} <span>({total})</span></h1>
      </div>
      <a className="shop-btn shop-btn-third" href={"?" + other}>{locale === "sw" ? "English" : "Kiswahili"}</a>
    </header>
    <ShopPaging locale={locale} preferences={preferences} narrowPhoneMax={params.narrow === "2" ? 2 : 3}
      position={{ total, page, pages, from, to, perPage }}>
      {!total && <p>{t.shop.emptyTitle} <a href={"?lang=" + locale}>{t.shop.clearResults}</a></p>}
      {families.map((family, i) => {
        const size = family.sizes.find(p => p.sku === family.defaultSku)!;
        return <Fragment key={family.id}>
          {bestSellerEnd !== null && (i === 0 || i === bestSellerEnd) &&
            <h2>{i < bestSellerEnd ? t.home.bestSellers : t.shop.paging.more}</h2>}
          <article data-family={family.id} className={styles.card}>
            {size.image && <Image alt="" src={size.image.src} width={160} height={160} unoptimized />}
            <div>
              <p>{brands.get(size.brandId)}</p>
              <h3>{productName(size)}</h3>
              <p>{size.packSize}</p>
              <strong><small>TZS</small> {formatAmount(size.price)}</strong>
            </div>
          </article>
        </Fragment>;
      })}
    </ShopPaging>
  </main>;
}
