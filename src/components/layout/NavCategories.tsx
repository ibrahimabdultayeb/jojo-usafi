import { ArrowSwap } from "@/components/ui/ArrowSwap";
import { AnimatedList } from "@/components/ui/AnimatedList";
import Link from "@/components/ui/LoadingLink";
import { useLocale } from "@/lib/i18n/client";

// Both compact surfaces keep the current catalogue links until the shared tiles land.
export function NavCategories({ links, close }: {
  links: { key: string; label: string; href: string }[];
  close: () => void;
}) {
  const { t } = useLocale();
  if (!links.length) return null;
  return <>
    <h2 data-drawer-item className="nav-section">{t.header.shopByCategory}</h2>
    <div data-drawer-item>
      <AnimatedList as="ul" stationary navigation className="nav-categories">
        {links.map(item => (
          <li key={item.key}>
            <Link className="group" href={item.href} onClick={close}>
              <ArrowSwap size={18} />
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </AnimatedList>
    </div>
  </>;
}
