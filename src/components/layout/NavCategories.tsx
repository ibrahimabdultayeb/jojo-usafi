import { CategoryTile } from "@/components/ui/CategoryTile";
import { AnimatedList } from "@/components/ui/AnimatedList";
import LoadingLink from "@/components/ui/LoadingLink";
import { useLocale } from "@/lib/i18n/client";

// LoadingLink consumes the panel's history entry before pushing the destination.
// A separate close handler would race that step.
export function NavCategories({ links }: {
  links: { key: string; label: string; href: string }[];
}) {
  const { t } = useLocale();
  if (!links.length) return null;
  return <>
    <h2 data-drawer-item className="nav-section">{t.header.shopByCategory}</h2>
    <div data-drawer-item>
      <AnimatedList as="ul" stationary navigation className="nav-categories">
        {links.map(item => (
          <li key={item.key}>
            <CategoryTile category={item.key} href={item.href} label={item.label}
              size="compact" linkComponent={LoadingLink} />
          </li>
        ))}
      </AnimatedList>
    </div>
  </>;
}
