import { getDictionary } from "@/lib/i18n";
import { WorkspaceLoader } from "@/components/ui/WorkspaceLoader";
export function PageLoading({ locale }: { locale: "en" | "sw" }) {
  return <WorkspaceLoader label={getDictionary(locale).common.loading} />;
}
