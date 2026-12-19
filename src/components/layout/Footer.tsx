import { orderCategories } from "@/lib/catalogue/category-order";
import { getSiteContent } from "@/lib/site-content";
import { categoryLabel } from "@/lib/catalogue/category-labels";
import Link from "@/components/ui/LoadingLink";
import { getContact } from "@/lib/contact";
import { getSiteLogo } from "@/lib/site-logo";
import { SocialLinks } from "./SocialLinks";
import { FooterGroups } from "./FooterGroups";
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
  const [content, contactInfo, logo] = await Promise.all([getSiteContent(locale), getContact(), getSiteLogo()]);
  const kitchen = hasKitchenCollection({ products, brands });
  const home = localePath(locale, "/");
  const shop = localePath(locale, "/shop");
  const contact = localePath(locale, "/contact");
  const links = categories
    .filter(category => category.slug !== "vehicle-care" || products.some(product => product.categoryId === category.id))
    .map(category => ({ key: category.slug, href: `${shop}?category=${category.slug}`, label: categoryLabel(category, locale) }));
  if (kitchen) links.push({ key: "kitchen", href: `${shop}?need=kitchen`, label: copy.categories[1][0] });
  const shopLinks = [
    { href: shop, label: t.footer.allProducts },
    ...orderCategories(links, link => link.key, content.categoryOrder),
  ];

  return (
    <footer className="showroom-footer">
      <div className="showroom-wrap showroom-footer-grid">
        <div className="showroom-footer-brand">
          <Logo compact logo={logo} />
          <p>{fill(t.footer.blurb, { area: t.serviceArea })}</p>
        </div>
        <FooterGroups groups={[
          { id: "shop", title: t.footer.shop, content: (
            <ul>
              {shopLinks.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}
            </ul>
          ) },
          { id: "information", title: copy.information, content: (
            <ul>
              <li><Link href={localePath(locale, "/track-order")}>{t.footer.trackOrder}</Link></li>
              <li><Link href={contact}>{t.footer.contactUs}</Link></li>
              <li><Link href={`${contact}#delivery-areas`}>{copy.deliveryAreas}</Link></li>
              <li><Link href={`${home}#how-ordering-works`}>{copy.ordering}</Link></li>
            </ul>
          ) },
          { id: "company", title: t.footer.company, content: (
            <>
              <ul>
                <li>Dar es Salaam, Tanzania</li>
                <li><Link href={contact}>{t.footer.contactUs}</Link></li>
                <li><Link href={`${contact}#returns`}>{t.returns.title}</Link></li>
              </ul>
              <SocialLinks links={contactInfo.socials} />
              <MotionPreference label={copy.reduceMotion} />
            </>
          ) },
        ]} />
      </div>
      <div className="showroom-wrap showroom-footer-bottom">
        <span>{fill(t.footer.rights, { year: new Date().getFullYear() })}</span>
        <span>{fill(t.footer.delivering, { area: t.serviceArea })}</span>
      </div>
    </footer>
  );
}
