import { shopMetadata, ShopView, type ShopSearchParams } from "@/views/ShopView";

const locale = "en" as const;

export function generateMetadata({ searchParams }: { searchParams: ShopSearchParams }) {
  return shopMetadata({ locale, searchParams });
}

export default function Page({ searchParams }: { searchParams: ShopSearchParams }) {
  return <ShopView locale={locale} searchParams={searchParams} />;
}
