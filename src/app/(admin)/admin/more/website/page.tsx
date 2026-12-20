import { AdminPage } from "@/components/admin/AdminShell";
import { WebsiteSettings } from "@/components/admin/website/WebsiteSettings";
import { getShopSettings, getWebsiteDraft } from "@/lib/admin/settings";
import { currentStaff } from "@/lib/admin/authorize";
import { adminCopy } from "@/lib/admin/locale";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.website.title };
}

export default async function AdminWebsitePage() {
  const [settings, staff, dict] = await Promise.all([getShopSettings(), currentStaff(), adminCopy()]);
  const draft = await getWebsiteDraft(settings.website);

  return (
    <AdminPage
      title={dict.admin.website.title}
      subtitle={dict.admin.website.subtitle}
      back={{ href: "/admin/more", label: dict.admin.common.more }}
    >
      <WebsiteSettings content={settings.website} draft={draft} role={staff?.role ?? "order_staff"} />
    </AdminPage>
  );
}
