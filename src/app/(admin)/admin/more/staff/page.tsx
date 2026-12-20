import { AdminPage } from "@/components/admin/AdminShell";
import { StaffManager } from "@/components/admin/staff/StaffManager";
import { getStaff } from "@/lib/admin/staff";
import { currentStaff } from "@/lib/admin/authorize";
import { adminCopy } from "@/lib/admin/locale";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.team.title };
}

export default async function AdminStaffPage() {
  const me = await currentStaff();
  const staff = await getStaff();
  const dict = await adminCopy();

  return (
    <AdminPage
      title={dict.admin.team.title}
      subtitle={dict.admin.team.subtitle}
      back={{ href: "/admin/more", label: dict.admin.common.more }}
    >
      <StaffManager staff={staff} role={me?.role ?? "order_staff"} currentId={me?.adminId ?? null} />
    </AdminPage>
  );
}
