import { Fragment } from "react";
import { Icon } from "./Icon";
import Link from "./LoadingLink";

type Crumb = { href: string; label: string };

export function Breadcrumbs({ label, links, current }: {
  label: string;
  links: Crumb[];
  current: string;
}) {
  return (
    <nav aria-label={label} className="storefront-breadcrumbs">
      {links.map(link => (
        <Fragment key={link.href}>
          <Link href={link.href}>{link.label}</Link>
          <Icon name="chevronRight" className="size-3 shrink-0" />
        </Fragment>
      ))}
      <span aria-current="page">{current}</span>
    </nav>
  );
}
