import { HomeMotion } from "@/components/home/HomeMotion";
import { cardPack } from "@/lib/catalogue/shelf";
import { curatedSizes } from "@/components/home/curated-products";
import { FeaturedShelf } from "@/components/home/FeaturedShelf";
import { BrandMarquee, ClosingShowroom, OrderingJourney, ShopByNeed, ShowroomHero } from "@/components/home/Showroom";
import { SurfexStory } from "@/components/home/SurfexStory";
import { CategoryTile, categoryTileLinks } from "@/components/ui/CategoryTile";
import { hasKitchenCollection } from "@/lib/catalogue/collections";
import { productName } from "@/lib/catalogue/format";
import { getCatalogue } from "@/lib/catalogue/queries";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";
import { getSiteContent } from "@/lib/site-content";

export async function HomeView({ locale }: { locale: Locale }) {
  const [content, { categories, brands, products }] = await Promise.all([getSiteContent(locale), getCatalogue()]);
  const kitchenAvailable = hasKitchenCollection({ products, brands });
  const tiles = content.sections.categories ? categoryTileLinks(
    categories.filter(category => products.some(product => product.categoryId === category.id)),
    locale, kitchenAvailable, localePath(locale, "/shop"), content.categoryOrder,
  ) : [];
  const surfex = products.find((product) => product.sku === "EP18-A07");

  return (
    <HomeMotion>
      <ShowroomHero locale={locale} content={content} products={products} hasTiles={tiles.length > 0} />
      {content.showPromo && content.promo && <p className="showroom-promo">{content.promo}</p>}
      {content.sections.brands && <BrandMarquee locale={locale} brands={brands} />}
      {tiles.length > 0 && (
        <section id="categories" className="home-categories showroom-wrap" aria-labelledby="home-categories-title">
          <h2 id="home-categories-title">{getDictionary(locale).categories.title}</h2>
          <div>
            {tiles.map(({ category, label, href }) => (
              <CategoryTile key={category} category={category} label={label} href={href} />
            ))}
          </div>
        </section>
      )}
      {content.sections.categories && (
        <ShopByNeed locale={locale} categories={categories} order={content.categoryOrder} kitchenAvailable={kitchenAvailable} />
      )}
      {content.sections.featured && (
        <FeaturedShelf locale={locale} products={curatedSizes(products).map(cardPack)} />
      )}
      {content.sections.featured && surfex && <SurfexStory product={cardPack(surfex)} locale={locale} slug={surfex.slug} name={[brands.find((brand) => brand.id === surfex.brandId)?.name, productName(surfex)].filter(Boolean).join(" ")} packSize={surfex.packSize} />}
      {content.sections.howItWorks && <OrderingJourney locale={locale} />}
      {content.sections.deliveryBanner && <ClosingShowroom locale={locale} />}
    </HomeMotion>
  );
}
