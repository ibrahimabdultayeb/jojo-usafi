import { RecoverySurface } from "@/components/ui/RecoverySurface";
import { RecoveryTitle } from "@/components/ui/RecoveryTitle";
import { getDictionary, type Locale } from "@/lib/i18n";
export function NotFoundView({ locale }: { locale: Locale }) {
  return <><RecoveryTitle title={getDictionary(locale).meta.notFoundTitle + " · Jojo Usafi"}/><RecoverySurface locale={locale}/></>;
}
