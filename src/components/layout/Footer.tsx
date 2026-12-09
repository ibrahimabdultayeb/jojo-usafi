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
