import { KeepFieldVisible } from "@/components/checkout/KeepFieldVisible";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ReportIssue } from "@/components/checkout/ReportIssue";
import { SocialLinks } from "@/components/layout/SocialLinks";
import { Icon } from "@/components/ui/Icon";
import { MobileDisclosure } from "@/components/ui/MobileDisclosure";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { fill, getDictionary, localePath, type Locale } from "@/lib/i18n";
import Link from "@/components/ui/LoadingLink";
import { getCheckoutZones } from "@/lib/commerce/checkout";
import { formatPrice } from "@/lib/format";
import { getContact, whatsappHref } from "@/lib/contact";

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
        label: reach.phone,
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
  const actionCard = "flex min-h-14 items-center gap-3 rounded-2xl px-4 font-display text-base font-bold";
  // The form sits in an accordion on phones (open when the address ends in #report); laptops are unchanged.
  const report = (
    <MobileDisclosure title={t.issue.title} hashIds={["report"]} className="max-lg:mt-4 max-lg:rounded-2xl max-lg:border max-lg:border-slate-200 max-lg:bg-white max-lg:px-4">
      <ReportIssue />
    </MobileDisclosure>
  );

  return (
    <div className="shell py-8 md:py-14">
      <KeepFieldVisible />
      <Breadcrumbs label={t.a11y.breadcrumb} links={[{ href: localePath(locale, "/"), label: t.shop.breadcrumbHome }]} current={t.contact.title} />
      <div className="mx-auto max-w-3xl">
        <header className="text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 md:text-5xl">
            {t.contact.title}
          </h1>
          {channels.length > 0 && <p className="mt-3 text-sm font-medium text-slate-700 md:text-base">
            {t.contact.subtitle}
          </p>}
        </header>

        {/* Phones: the quickest ways to talk to us come first. Real contact details only. */}
        <div className="mt-6 grid gap-3 lg:hidden">
          {/* Nothing configured yet: say so plainly, and lead with the route that works today. */}
          {channels.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h2 className="font-display text-lg font-bold text-slate-900">{t.contact.pendingTitle}</h2>
              <p className="mt-1 text-sm leading-relaxed font-medium text-slate-700">{t.contact.pendingBody}</p>
            </div>
          )}
          {whatsapp && (
            <a href={whatsapp.action.href} target="_blank" rel="noopener noreferrer" className={`${actionCard} bg-[#25D366] text-white`}>
              <WhatsAppIcon className="h-6 w-6 shrink-0" />
              {t.footer.whatsappCta}
            </a>
          )}
          {phone && (
            <a href={phone.action.href} className={`${actionCard} bg-slate-900 text-white`}>
              <Icon name="phone" className="h-6 w-6 shrink-0" />
              <span className="min-w-0">{t.contact.callTitle} <span className="font-semibold">· {phone.action.label}</span></span>
            </a>
          )}
          {mail && (
            <a href={mail.action.href} className={`${actionCard} border-2 border-slate-200 bg-white text-slate-900`}>
              <Icon name="mail" className="h-6 w-6 shrink-0" />
              <span className="min-w-0 break-all">{t.contact.emailTitle} <span className="font-semibold">· {mail.action.label}</span></span>
            </a>
          )}
          <Link href={localePath(locale, "/track-order")} className={`${actionCard} ${channels.length === 0 ? "justify-center bg-slate-900 text-white" : "border-2 border-slate-900 bg-white text-slate-900"}`}>
            <Icon name="package" className="h-6 w-6 shrink-0" />
            {t.footer.trackOrder}
          </Link>
        </div>

        {channels.length === 0 && report}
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
                className="mt-4 flex min-h-12 items-center justify-center rounded-full bg-slate-900 px-4 text-sm font-bold break-all text-white transition-colors hover:bg-brand-600"
              >
                {channel.action.label}
              </a>
            </li>
          ))}
        </ul>}
        <SocialLinks links={reach.socials} />
        {channels.length > 0 && report}
        <Link href={localePath(locale, "/track-order")} className="mt-3 inline-flex min-h-11 items-center font-bold text-slate-800 underline max-lg:hidden">{t.footer.trackOrder}</Link>

        <MobileDisclosure id="delivery-areas" title={t.contact.areaTitle} className="scroll-target mt-8 rounded-3xl border border-slate-200 bg-slate-50 p-6 md:p-8 max-lg:px-4! max-lg:py-1!">
          <h2 className="font-display text-xl font-bold text-slate-900 max-lg:hidden md:text-2xl">
            {t.contact.areaTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed font-medium text-slate-600 md:text-base">
            {fill(t.contact.areaBody, { area: t.serviceArea })}
          </p>
          {zones.length === 0 && <p className="mt-4 text-sm text-slate-600">{t.checkout.zoneNone}</p>}
          {zones.length > 0 && <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {zones.map((zone) => <li key={zone.slug} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
              <span className="font-semibold">{zone.name}</span><strong>{zone.freeDelivery ? t.checkout.free : formatPrice(zone.feeTzs)}</strong>
            </li>)}
          </ul>}
          {!reach.placeholder.address && <p className="mt-4 flex items-center gap-2 text-sm font-bold text-slate-700">
            <Icon name="mapPin" className="h-4 w-4 text-brand-600" />
            {reach.addressLine}
          </p>}
        </MobileDisclosure>

        <MobileDisclosure id="returns" title={t.returns.title} className="scroll-target mt-8 rounded-3xl border border-slate-200 bg-white p-6 md:p-8 max-lg:px-4! max-lg:py-1!">
          <h2 className="font-display text-xl font-bold text-slate-900 max-lg:hidden md:text-2xl">{t.returns.title}</h2>
          <p className="mt-2 text-sm leading-relaxed font-medium text-slate-600">{t.returns.damaged}</p>
          <p className="mt-2 text-sm leading-relaxed font-medium text-slate-600">{t.returns.opened}</p>
          <p className="mt-2 text-sm leading-relaxed font-medium text-slate-600">{t.returns.confirm} {t.returns.refundWay}</p>
          <p className="mt-2 text-sm leading-relaxed font-medium text-slate-600">{t.returns.contact}</p>
          <a href="#report" className="mt-3 inline-flex min-h-11 items-center font-bold text-slate-900 underline">{t.issue.title}</a>
        </MobileDisclosure>
      </div>
    </div>
  );
}
