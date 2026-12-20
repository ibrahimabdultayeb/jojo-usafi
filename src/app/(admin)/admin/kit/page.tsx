import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminPage } from "@/components/admin/AdminShell";
import { KitShowcase } from "@/components/admin/kit/showcase/KitShowcase";
import { currentStaff } from "@/lib/admin/authorize";

// The shared admin kit showcase (ADMIN-UI W2-KIT-A). Staff only, never in the
// navigation, never indexed (the admin layout already sets noindex; repeated here).
export const metadata: Metadata = { title: "Admin Kit", robots: { index: false, follow: false } };

export default async function AdminKitPage() {
  const staff = await currentStaff();
  if (!staff) redirect("/admin/sign-in");
  return <AdminPage title="Admin Kit" subtitle="Shared building blocks for the admin redesign, in every state. Not linked from the menu.">
    <KitShowcase/>
  </AdminPage>;
}
