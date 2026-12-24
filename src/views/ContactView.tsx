import { KeepFieldVisible } from "@/components/checkout/KeepFieldVisible";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ReportIssue } from "@/components/checkout/ReportIssue";
import { SocialLinks } from "@/components/layout/SocialLinks";
import { Price } from "@/components/support/SupportParts";
import { Icon } from "@/components/ui/Icon";
import { MobileDisclosure } from "@/components/ui/MobileDisclosure";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { fill, getDictionary, localePath, type Locale } from "@/lib/i18n";
import Link from "@/components/ui/LoadingLink";
import { getCheckoutZones } from "@/lib/commerce/checkout";
import { getContact, whatsappHref } from "@/lib/contact";
import { formatPhoneE164 } from "@/lib/domain/phone";
import "./support-pages.css";

/**
 * Contact.
 *
 * Below 1024 px (approved mobile redesign, 23 Dec 2026): a short left-aligned title, ONE list
 * of rows (instead of several box styles) — WhatsApp, Call and Email ONLY when the shop has set
 * real details in Admin, then Track Your Order — and one white card where Report a problem,
 * Where We Deliver and Returns fold open in place. `#report`, `#delivery-areas` and `#returns`
 * open their fold every time (MobileDisclosure). Styles: support-pages.css.
 * Laptops keep today's layout (the cards and sections drawn by the Tailwind classes).
 */
export async function ContactView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  // Publish only configured contact channels. A delivery lookup failure should
  // not hide the shop’s contact information.
  const [reach, zones] = await Promise.all([getContact(), getCheckoutZones().catch(() => [])]);

  const channels = [
    {
      key: "whatsapp",
      available: !reach.placeholder.whatsapp && reach.whatsappNumber !== "255700000000",
      title: t.contact.whatsappTitle,
      body: t.contact.whatsappBody,
      action: {
        label: t.contact.whatsappCta,
        href: whatsappHref(reach.whatsappNumber, t.support.questionMessage),
        external: true,
      },
    },
    {
      key: "phone",
      available: !reach.placeholder.phone,
      title: t.contact.callTitle,
      body: t.contact.callBody,
      action: {
        // Readable ("+255 712 884 210"); the link keeps the plain number.
        label: formatPhoneE164(reach.phone.replace(/\s/g, "")),
        href: `tel:${reach.phone.replace(/\s/g, "")}`,
        external: false,
      },
    },
    {
      key: "mail",
      available: !reach.placeholder.email,
      title: t.contact.emailTitle,
      body: t.contact.emailBody,
      action: { label: reach.email, href: `mailto:${reach.email}`, external: false },
    },
  ].filter((channel) => channel.available);

  const whatsapp = channels.find((channel) => channel.key === "whatsapp");
  const phone = channels.find((channel) => channel.key === "phone");
  const mail = channels.find((channel) => channel.key === "mail");
  const socials = <SocialLinks links={reach.socials} />;
  const chevron = <Icon name="chevronRight" />;

  return (
    <div className="sp-page shell py-8 md:py-14">
      <KeepFieldVisible />
      {/* Phones and tablets: no breadcrumb (redesign). */}
      <div className="max-lg:hidden">
        <Breadcrumbs label={t.a11y.breadcrumb} links={[{ href: localePath(locale, "/"), label: t.shop.breadcrumbHome }]} current={t.contact.title} />
      </div>
      <div className="sp-col sp-col-wide mx-auto max-w-3xl">
        <header className="sp-head text-center">
          <h1 className="sp-title font-display text-3xl font-bold tracking-tight text-slate-900 md:text-5xl">
            {t.contact.title}
          </h1>
          {channels.length > 0 && <p className="sp-sub mt-3 text-sm font-medium text-slate-700 md:text-base">
            {t.contact.subtitle}
          </p>}
        </header>

        {/* Phones and tablets: ONE list. Real contact details only; nothing set yet says so. */}
        <div className="sp-card sp-card-list lg:hidden">
          <ul className="sp-rows">
            {channels.length === 0 && (
              <li>
                <div className="sp-row">
                  <span className="sp-ic sp-ic-wait"><Icon name="clock" /></span>
                  <div className="sp-row-tx"><b>{t.contact.pendingTitle}</b><span>{t.contact.pendingBody}</span></div>
                </div>
              </li>
            )}
            {whatsapp && (
              <li>
                <a className="sp-row" href={whatsapp.action.href} target="_blank" rel="noopener noreferrer">
                  <span className="sp-ic sp-ic-wa"><WhatsAppIcon /></span>
                  <div className="sp-row-tx"><b>{whatsapp.title}</b><span>{whatsapp.body}</span></div>
                  {chevron}
                </a>
              </li>
            )}
            {phone && (
              <li>
                <a className="sp-row" href={phone.action.href}>
                  <span className="sp-ic"><Icon name="phone" /></span>
                  <div className="sp-row-tx"><b>{phone.title}</b><span><span className="sp-value">{phone.action.label}</span> · {phone.body}</span></div>
                  {chevron}
                </a>
              </li>
            )}
            {mail && (
              <li>
                <a className="sp-row" href={mail.action.href}>
                  <span className="sp-ic"><Icon name="mail" /></span>
                  <div className="sp-row-tx"><b>{mail.title}</b><span><span className="sp-value">{mail.action.label}</span> · {mail.body}</span></div>
                  {chevron}
                </a>
              </li>
            )}
            <li>
              <Link className="sp-row" href={localePath(locale, "/track-order")}>
                <span className="sp-ic"><Icon name="package" /></span>
                <div className="sp-row-tx"><b>{t.footer.trackOrder}</b><span>{t.track.subtitle}</span></div>
                {chevron}
              </Link>
            </li>
          </ul>
        </div>
        <div className="sp-socials lg:hidden">{socials}</div>

        {/* Laptops: the channel cards, as before. */}
        {channels.length > 0 && <ul className="mt-8 grid gap-4 max-lg:hidden sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
          {channels.map((channel) => (
            <li
              key={channel.key}
              className="flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                {channel.key === "whatsapp" ? (
                  <WhatsAppIcon className="h-5 w-5" />
                ) : (
                  <Icon name={channel.key === "phone" ? "phone" : "mail"} className="h-5 w-5" />
                )}
              </span>
              <h2 className="mt-4 font-display text-base font-bold text-slate-900">
                {channel.title}
              </h2>
              <p className="mt-1 flex-1 text-sm font-medium text-slate-600">{channel.body}</p>
              <a
                href={channel.action.href}
                {...(channel.action.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="main-action mt-4 flex min-h-12 items-center justify-center rounded-full bg-slate-900 px-4 text-sm font-bold break-all text-white transition-colors hover:bg-brand-600"
              >
                {channel.action.label}
              </a>
            </li>
          ))}
        </ul>}
        {channels.length > 0 && <div className="max-lg:hidden">{socials}</div>}

        {/* Phones and tablets: one white card, three folds. Laptops: the sections, as before. */}
        <div className="sp-card sp-card-folds">
          <MobileDisclosure title={t.issue.title} hashIds={["report"]}>
            <ReportIssue />
          </MobileDisclosure>
          {channels.length === 0 && <div className="max-lg:hidden">{socials}</div>}
          <Link href={localePath(locale, "/track-order")} className="mt-3 inline-flex min-h-11 items-center font-bold text-slate-800 underline max-lg:hidden">{t.footer.trackOrder}</Link>

          <MobileDisclosure id="delivery-areas" title={t.contact.areaTitle} className="lg:mt-8 lg:rounded-3xl lg:border lg:border-slate-200 lg:bg-slate-50 lg:p-8">
            <h2 className="font-display text-xl font-bold text-slate-900 max-lg:hidden md:text-2xl">
              {t.contact.areaTitle}
            </h2>
            <p className="sp-text mt-2 text-sm leading-relaxed font-medium text-slate-600 md:text-base">
              {fill(t.contact.areaBody, { area: t.serviceArea })}
            </p>
            {zones.length === 0 && <p className="sp-text sp-text-muted mt-4 text-sm text-slate-600">{t.checkout.zoneNone}</p>}
            {zones.length > 0 && <ul className="sp-zones mt-5 grid gap-2 sm:grid-cols-2">
              {zones.map((zone) => <li key={zone.slug} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
                <span className="sp-zone-name font-semibold">{zone.name}</span>
                <strong>{zone.freeDelivery ? <span className="sp-free">{t.checkout.free}</span> : <Price amount={zone.feeTzs} />}</strong>
              </li>)}
            </ul>}
            {!reach.placeholder.address && <p className="sp-addr mt-4 flex items-center gap-2 text-sm font-bold text-slate-700">
              <Icon name="mapPin" className="h-4 w-4 text-brand-600" />
              {reach.addressLine}
            </p>}
          </MobileDisclosure>

          <MobileDisclosure id="returns" title={t.returns.title} className="lg:mt-8 lg:rounded-3xl lg:border lg:border-slate-200 lg:bg-white lg:p-8">
            <h2 className="font-display text-xl font-bold text-slate-900 max-lg:hidden md:text-2xl">{t.returns.title}</h2>
            <p className="sp-text mt-2 text-sm leading-relaxed font-medium text-slate-600">{t.returns.damaged}</p>
            <p className="sp-text mt-2 text-sm leading-relaxed font-medium text-slate-600">{t.returns.opened}</p>
            <p className="sp-text mt-2 text-sm leading-relaxed font-medium text-slate-600">{t.returns.confirm} {t.returns.refundWay}</p>
            <p className="sp-text mt-2 text-sm leading-relaxed font-medium text-slate-600">{t.returns.contact}</p>
            <a href="#report" className="sp-btn sp-btn-third mt-3 inline-flex min-h-11 items-center font-bold text-slate-900 underline">{t.issue.title}</a>
          </MobileDisclosure>
        </div>
      </div>
    </div>
  );
}
