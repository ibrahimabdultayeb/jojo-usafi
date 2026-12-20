import type { Metadata } from "next";
import { ProductView } from "@/views/ProductView";
import { getProducts } from "@/lib/catalogue/queries";
import { productPageJsonLd, productPageMetadata } from "@/lib/seo/product-page";

const locale = "sw" as const;

type Params = Promise<{ slug: string }>;

/** Only publishable products are prerendered — the shelf is the source of truth. */
export async function generateStaticParams() {
  return (await getProducts()).map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return productPageMetadata(locale, (await params).slug);
}

export default async function Page({ params }: { params: Params }) {
  const { slug } = await params;
  // Product/Offer JSON-LD, server-rendered (SEO-02b). Null for unknown slugs.
  const jsonLd = await productPageJsonLd(locale, slug);
  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />}
      <ProductView locale={locale} slug={slug} />
    </>
  );
}
