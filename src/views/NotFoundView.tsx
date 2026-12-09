import { RecoverySurface } from "@/components/ui/RecoverySurface";
import { getDictionary, type Locale } from "@/lib/i18n";

export function NotFoundView({ locale }: { locale: Locale }) {
  return <>
    <title>{getDictionary(locale).meta.notFoundTitle} · Jojo Usafi</title>
    <meta name="robots" content="noindex"/>
    <RecoverySurface locale={locale}/>
  </>;
}
