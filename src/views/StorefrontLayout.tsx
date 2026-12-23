import type { StorefrontDictionary } from "@/lib/i18n/dictionaries/storefront-en";
import { LocaleProvider } from "@/lib/i18n/client";
import { earlyAddScript } from "@/components/product/early-add";
import { linkRecoveryScript } from "@/lib/a11y/link-recovery";
import type { Metadata, Viewport } from "next";
import { Fragment, type ReactNode } from "react";
import "@/app/globals.css";
import "@/app/shop-tokens.css";
import "./showroom.css";
// The general error page (error.tsx -> PageRecovery) is most often seen on a failing
// connection, so its styles load with every page instead of on demand (audit S6a):
// requested only when the error happened, they never arrived offline (giant icons, bare text).
import "@/components/ui/recovery.css";

import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Footer } from "@/components/layout/Footer";
import { StorefrontNavigation } from "@/components/ui/StorefrontNavigation";
import { Header } from "@/components/layout/Header";
import { LanguageGate } from "@/components/layout/LanguageGate";
import { SupportButton } from "@/components/layout/SupportButton";
import { ShowroomMotion } from "@/components/layout/ShowroomMotion";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { StorefrontEvents } from "@/lib/analytics/StorefrontEvents";
import { CartProvider } from "@/lib/cart";
import { CatalogueProvider } from "@/lib/catalogue/CatalogueContext";
import { ContactProvider } from "@/lib/ContactContext";
import { getContact } from "@/lib/contact";
import { hasKitchenCollection } from "@/lib/catalogue/collections";
import { getCatalogue } from "@/lib/catalogue/queries";
import { getDictionary, localeAlternates, localeTag, type Locale } from "@/lib/i18n";
import { isStaging } from "@/lib/environment";
import { getSiteContent } from "@/lib/site-content";
import { getSiteLogo } from "@/lib/site-logo";
import { PreviewBar } from "@/components/layout/PreviewBar";
import { site } from "@/lib/site";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0A1B3D",
};

/** Root metadata for one language, including its hreflang alternates. */
export function storefrontMetadata(locale: Locale): Metadata {
  const t = getDictionary(locale);
  return {
    metadataBase: new URL(site.url),
    title: { default: t.meta.siteTitle, template: `%s · ${site.name}` },
    description: t.meta.siteDescription,
    alternates: localeAlternates(locale, "/"),
    // Belt and braces with `robots.txt`. That file asks a crawler not to FETCH
    // a page; this asks it not to LIST one — and a page linked from elsewhere
    // can be listed without ever being fetched.
    ...(isStaging() ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      siteName: site.name,
      locale: localeTag[locale].replace("-", "_"),
      type: "website",
    },
  };
}

/**
 * The shared storefront chrome.
 *
 * Each language has its own root layout so `<html lang>` is correct in the
 * static HTML rather than corrected after hydration. Both call this with their
 * own locale, so there is exactly one copy of the markup.
 */
export async function StorefrontLayout({
  locale,
  words,
  children,
}: {
  locale: Locale;
  words: StorefrontDictionary;
  children: ReactNode;
}) {
  const t = getDictionary(locale);
  const [catalogue, content, contact, logo] = await Promise.all([
    getCatalogue(), getSiteContent(locale), getContact(), getSiteLogo(),
  ]);
  const navigation = {
    brands: catalogue.brands,
    categories: catalogue.categories,
    kitchenAvailable: hasKitchenCollection(catalogue),
  };

  return (
    <html lang={localeTag[locale]}>
      <body className="jojo-storefront min-h-screen antialiased selection:bg-brand-100">
        <LocaleProvider locale={locale} words={words}>
        <ShowroomMotion>
          <CatalogueProvider catalogue={navigation}>
          <ContactProvider contact={contact}>
          <CartProvider><StorefrontEvents /><StorefrontNavigation>
            {/* Keep the capture listener ahead of every Add button, but inside the providers.
                A sibling before the lazy locale provider can shift useId paths on a hydration retry. */}
            <script dangerouslySetInnerHTML={{ __html: earlyAddScript + linkRecoveryScript }} />
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-70 focus:rounded-full focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-bold focus:text-slate-900 focus:shadow-xl"
            >
              {t.skipToContent}
            </a>
            <PreviewBar locale={locale} />
            {content.showAnnouncement && <AnnouncementBar override={content.announcement} />}
            <Header categoryOrder={content.categoryOrder} logo={logo} />
            <main id="main" tabIndex={-1} className="relative z-0 flex min-h-[calc(100svh-var(--showroom-nav-height))] w-full flex-col bg-white">
              {/* Keep streamed children in their own fiber: an unkeyed fragment is flattened.
                  Retrying a suspended child must not reclaim the already hydrated main. */}
              <Fragment key="route-content">{children}</Fragment>
            </main>
            {/* Keep fixed cart/checkout actions after the form in tab order, outside main's z-0 layer. */}
            <div id="checkout-bar-root" className="contents" />
            <Footer locale={locale} />
            {!contact.placeholder.whatsapp && <SupportButton />}
            <CartDrawer />
            <LanguageGate />
          </StorefrontNavigation></CartProvider>
          </ContactProvider>
          </CatalogueProvider>
        </ShowroomMotion>
        </LocaleProvider>
      </body>
    </html>
  );
}
