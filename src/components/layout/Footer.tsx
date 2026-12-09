import { categoryLabel } from "@/lib/catalogue/category-labels";
import Link from "@/components/ui/LoadingLink";
import { Logo } from "./Logo";
import { MotionPreference } from "./ShowroomMotion";
import { showroomCopy } from "@/components/home/showroom-copy";
import { hasKitchenCollection } from "@/lib/catalogue/collections";
import { getCatalogue } from "@/lib/catalogue/queries";
import { fill, getDictionary, localePath, type Locale } from "@/lib/i18n";

export async function Footer({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const copy = showroomCopy(locale);
  const { categories, brands, products } = await getCatalogue();
  const kitchen = hasKitchenCollection({ products, brands });
  const home = localePath(locale, "/");
  const shop = localePath(locale, "/shop");
  const contact = localePath(locale, "/contact");
  const layout = ["laundry-care", "washroom-and-surface-care", "housekeeping", "personal-care", "vehicle-care"];
  const shopLinks = [
    { href: shop, label: t.footer.allProducts },
    ...layout.flatMap(slug => {
      const category = categories.find(item => item.slug === slug);
      if (!category || (slug === "vehicle-care" && !products.some(product => product.categoryId === category.id))) return [];
      return [{ href: `${shop}?category=${slug}`, label: categoryLabel(category, locale) }];
    }),
  ];

  return (
    <footer className="showroom-footer">
      <div className="showroom-wrap showroom-footer-grid">
        <div className="showroom-footer-brand">
          <Logo compact />
          <p>{fill(t.footer.blurb, { area: t.serviceArea })}</p>
        </div>
        <div>
          <h2>{t.footer.shop}</h2>
          <ul>
            {shopLinks.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}
            {kitchen && <li><Link href={`${shop}?need=kitchen`}>{copy.categories[1][0]}</Link></li>}
          </ul>
        </div>
        <div>
          <h2>{copy.information}</h2>
          <ul>
            <li><Link href={localePath(locale, "/track-order")}>{t.footer.trackOrder}</Link></li>
            <li><Link href={contact}>{t.footer.contactUs}</Link></li>
            <li><Link href={`${contact}#delivery-areas`}>{copy.deliveryAreas}</Link></li>
            <li><Link href={`${home}#how-ordering-works`}>{copy.ordering}</Link></li>
          </ul>
        </div>
        <div>
          <h2>{t.footer.company}</h2>
          <ul>
            <li>Dar es Salaam, Tanzania</li>
            <li><Link href={contact}>{t.footer.contactUs}</Link></li>
          </ul>
          <MotionPreference label={copy.reduceMotion} />
        </div>
      </div>
      <div className="showroom-wrap showroom-footer-bottom">
        <span>{fill(t.footer.rights, { year: new Date().getFullYear() })}</span>
        <span>{fill(t.footer.delivering, { area: t.serviceArea })}</span>
      </div>
    </footer>
  );
}
