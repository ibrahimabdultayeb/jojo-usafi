import { SubmitButton } from "@/components/ui/SubmitButton";
import { AdminPage } from "@/components/admin/AdminShell";
import { Card } from "@/components/admin/ui";
import type { AdminIconName } from "@/components/admin/kit/AdminIcon";
import { MoreTiles } from "./MoreTiles";
import { can, type Capability } from "@/lib/admin/permissions";
import { currentStaff } from "@/lib/admin/authorize";
import { adminCopy } from "@/lib/admin/locale";
import { fill, type Dictionary } from "@/lib/i18n";
import { signOutAction } from "../sign-in/actions";

export async function generateMetadata() {
  return { title: (await adminCopy()).admin.common.more };
}

type ItemKey = keyof Dictionary["admin"]["more"]["items"];

/** The tiles, in order. What each says (and what each role is told) lives in the dictionary. */
const ITEMS: {
  key: ItemKey;
  href: string;
  icon: AdminIconName;
  capability: Capability;
  soon?: boolean;
}[] = [
  {key:"issues",href:"/admin/order-issues",icon:"orderIssues",capability:"orders.view"},
  {key:"inventory",href:"/admin/inventory",icon:"inventory",capability:"products.view"},
  {key:"media",href:"/admin/more/media",icon:"mediaLibrary",capability:"products.view"},
  {key:"activity",href:"/admin/more/activity",icon:"activityLog",capability:"orders.view"},
  {key:"zones",href:"/admin/more/delivery-zones",icon:"deliveryZones",capability:"delivery.manage"},
  {key:"sync",href:"/admin/more/catalogue-sync",icon:"catalogueSync",capability:"catalogue.sync"},
  {key:"website",href:"/admin/more/website",icon:"website",capability:"website.manage"},
  {key:"reports",href:"/admin/more/analytics",icon:"reports",capability:"analytics.view"},
  // Every staff role reads Progress; money rows exist only for the Owner and Manager.
  {key:"progress",href:"/admin/more/analytics/progress",icon:"progress",capability:"orders.view"},
  {key:"reorder",href:"/admin/more/analytics/reorder",icon:"lowStock",capability:"orders.view"},
  {key:"staff",href:"/admin/more/staff",icon:"team",capability:"staff.manage"},
  {key:"settings",href:"/admin/more/settings",icon:"storeSettings",capability:"settings.socials"},
];

/**
 * The overflow menu.
 *
 * Entries are filtered by the signed-in staff member's real capabilities, so an
 * Order staff account simply sees a shorter list. Hiding an entry is a courtesy
 * to the reader, not the boundary: the pages behind them are governed by Row
 * Level Security, and every write additionally passes `authorize()`.
 */
export default async function AdminMorePage() {
  const [staff, dict] = await Promise.all([currentStaff(), adminCopy()]);
  const t = dict.admin.more;
  const role = staff?.role ?? "order_staff";
  const allowed = ITEMS.filter((item) => can(role, item.capability));

  return (
    <AdminPage
      title={dict.admin.common.more}
      subtitle={allowed.length > 0 ? t.subtitle : t.subtitleNone}
    >
      {/*
        An Order staff account manages none of these, so the card would be an
        empty box. Saying why is kinder than showing nothing, and it is the
        truth: they are not missing anything, they simply do not do this part.
      */}
      {allowed.length === 0 && (
        <Card className="mb-5 p-4">
          <p className="text-sm font-bold text-slate-900">{t.noneTitle}</p>
          <p className="mt-1 text-sm font-medium text-slate-500">
            {t.noneBody}
          </p>
        </Card>
      )}

      <MoreTiles hidden={allowed.length === 0}
        items={allowed.map(({ key, href, icon, soon }) => ({ href, label: t.items[key].label, hint: t.items[key].hint, icon, soon }))}/>

      <Card className="p-4">
        <p className="text-sm font-bold text-slate-900">
          {staff ? fill(t.signedInAs, { name: staff.name }) : t.notSignedIn}
        </p>
        <p className="mt-0.5 text-sm font-medium text-slate-500">
          {staff
            ? `${dict.adminToolbar[role]} — ${t.roleSummary[role]}`
            : t.signInHint}
        </p>
        <form action={signOutAction} className="mt-3">
          <SubmitButton
            type="submit"
            className="min-h-12 w-full rounded-xl border-2 border-slate-200 bg-white px-4 font-display text-sm font-bold text-slate-900 transition-colors hover:bg-slate-50"
          >
            {staff ? t.signOut : t.goSignIn}
          </SubmitButton>
        </form>
      </Card>
    </AdminPage>
  );
}
