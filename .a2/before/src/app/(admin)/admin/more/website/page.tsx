import { AdminPage } from "@/components/admin/AdminShell";
import { WebsiteSettings } from "@/components/admin/website/WebsiteSettings";
import { getShopSettings, getWebsiteDraft } from "@/lib/admin/settings";
import { currentStaff } from "@/lib/admin/authorize";

export const metadata = { title: "Website" };

export default async function AdminWebsitePage() {
  const [settings, staff] = await Promise.all([getShopSettings(), currentStaff()]);
  const draft = await getWebsiteDraft(settings.website);

  return (
    <AdminPage
      title="Website"
      subtitle="The words customers read, in both languages. Edit, preview, then publish."
      back={{ href: "/admin/more", label: "More" }}
    >
      <WebsiteSettings content={settings.website} draft={draft} role={staff?.role ?? "order_staff"} />
    </AdminPage>
  );
}
