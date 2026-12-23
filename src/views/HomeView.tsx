import { HomeMotion } from "@/components/home/HomeMotion";
import { curatedProducts } from "@/components/home/curated-products";
import { FeaturedShelf } from "@/components/home/FeaturedShelf";
import { BrandMarquee, ClosingShowroom, OrderingJourney, ShopByNeed, ShowroomHero } from "@/components/home/Showroom";
import { SurfexStory } from "@/components/home/SurfexStory";
import { hasKitchenCollection } from "@/lib/catalogue/collections";
import { productName } from "@/lib/catalogue/format";
import { getCatalogue } from "@/lib/catalogue/queries";
import type { Locale } from "@/lib/i18n";
import { getSiteContent } from "@/lib/site-content";

export async function HomeView({ locale }: { locale: Locale }) {
  const [content, { categories, brands, products }] = await Promise.all([getSiteContent(locale), getCatalogue()]);
  const kitchenAvailable = hasKitchenCollection({ products, brands });
  const surfex = products.find((product) => product.sku === "EP18-A07");

  return (
    <HomeMotion>
      <ShowroomHero locale={locale} content={content} products={products} categories={categories} kitchenAvailable={kitchenAvailable} />
      {content.showPromo && content.promo && <p className="showroom-promo">{content.promo}</p>}
      {content.sections.brands && <BrandMarquee locale={locale} brands={brands} />}
      {content.sections.categories && (
        <ShopByNeed locale={locale} categories={categories} order={content.categoryOrder} kitchenAvailable={kitchenAvailable} />
      )}
      {content.sections.featured && (
        <FeaturedShelf locale={locale} products={products.filter(p => curatedProducts.some(([sku]) => sku === p.sku))} />
      )}
      {content.sections.featured && surfex && <SurfexStory locale={locale} slug={surfex.slug} name={[brands.find((brand) => brand.id === surfex.brandId)?.name, productName(surfex)].filter(Boolean).join(" ")} packSize={surfex.packSize} />}
      {content.sections.howItWorks && <OrderingJourney locale={locale} />}
      {content.sections.deliveryBanner && <ClosingShowroom locale={locale} />}
    </HomeMotion>
  );
}
