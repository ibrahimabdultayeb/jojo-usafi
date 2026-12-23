"use client";

import { AdminToolbar, Pager } from "@/components/admin/toolbar/AdminToolbar";
import { useAdminList, useToolbarCopy } from "@/components/admin/toolbar/useAdminList";
import { paginate } from "@/components/admin/toolbar/model";
import { AdminState } from "../AdminState";
import { AnimatedRows } from "@/components/admin/motion/AnimatedRows";
import { Appear } from "../motion/Appear";
import { CountTo } from "../motion/CountTo";
import { useAdminToast } from "../motion/Toast";
import GlideSelect from "@/components/ui/GlideSelect";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Field, Sheet, inputClass, useSheetPresence } from "@/components/admin/ui";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { type Role } from "@/lib/admin/permissions";
import { useLocale } from "@/lib/i18n/client";
import { fill } from "@/lib/i18n";
import { activityLabel } from "@/lib/admin/presence";
import {
  changeStaffRoleAction,
  inviteStaffAction,
  setStaffActiveAction,
  type ActionResult,
} from "@/lib/admin/owner-actions";
import type { StaffMember } from "@/lib/admin/staff";

/**
 * Who can use the dashboard.
 *
 * Owner-only, and it says so rather than showing a Manager a screen full of
 * controls that will all be refused. Passwords appear nowhere: Supabase sends
 * the invitation and owns the credential, and this screen never sees one.
 *
 * The last active Owner is drawn without controls at all. The database refuses
 * to demote or deactivate them regardless — that guarantee is a trigger, not a
 * disabled button — but offering the button and then refusing would be a worse
 * way to learn it.
 */
export function StaffManager({
  staff,
  role,
  currentId,
}: {
  staff: StaffMember[];
  role: Role;
  currentId: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [workingKey, setWorkingKey] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const invitePresent = useSheetPresence(inviteOpen);
  const inFlight = useRef(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const { toast } = useAdminToast();
  const dict = useToolbarCopy();
  const tm = dict.admin.team;

  const isOwner = role === "owner";

  function run(operation: () => Promise<ActionResult>, onDone?: () => void, key = "invite") {
    if (inFlight.current) return;
    inFlight.current = true;
    setWorkingKey(key);
    setResult(null);
    startTransition(async () => {
      let outcome: ActionResult;
      try { outcome = await operation(); } catch { outcome = {ok:false,message:dict.adminProduct.saveFailed}; } finally { inFlight.current = false; }
      setResult(outcome);
      if (outcome.ok) {
        onDone?.();
        router.refresh();
        toast({ message: outcome.message });
      } else if (key !== "invite") {
        // The invite sheet shows its own failure next to the form it belongs to.
        toast({ message: outcome.message, error: true, retry: () => run(operation, onDone, key) });
      }
    });
  }
  /** The Button feedback state for one card's action. */
  const stateFor = (key: string) => workingKey !== key ? "idle" as const
    : pending ? "busy" as const : result ? (result.ok ? "done" as const : "failed" as const) : "idle" as const;

  const t = dict.adminToolbar;
  const list = useAdminList([
    {key:"role", label:t.role, options:(["owner","manager","order_staff"] as const).map(value => ({value,label:t[value]}))},
    {key:"status", label:t.status, options:[{value:"active",label:t.active},{value:"off",label:t.off}]},
  ], [{value:"name",label:t.name},{value:"newest",label:t.newest},{value:"oldest",label:t.oldest}]);
  const visible = staff.filter(person => list.matches([person.name,person.email].join(" "), {
    role:person.role, status:person.active ? "active" : "off",
  })).sort((a,b) => Number(b.active) - Number(a.active) || (list.sort === "name" ? a.name.localeCompare(b.name)
    : (list.sort === "newest" ? -1 : 1) * (Date.parse(a.createdAt) - Date.parse(b.createdAt))));
  const resultPage = paginate(visible,list.page);
  if (!isOwner) {
    return <AdminState icon="security" title={tm.ownerRequiredTitle} body={tm.ownerRequiredBody}/>;
  }

  const active = staff.filter((person) => person.active);
  const inactive = resultPage.rows.filter((person) => !person.active);
  const card = (person: StaffMember) => <StaffCard
    person={person}
    isYou={person.id === currentId}
    workingKey={workingKey}
    pending={pending}
    activeState={stateFor(`${person.id}:active`)}
    onRole={(next) => run(() => changeStaffRoleAction(person.id, next), undefined, `${person.id}:role`)}
    onActive={(next) => run(() => setStaffActiveAction(person.id, next), undefined, `${person.id}:active`)}
  />;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">
          <CountTo value={active.length} format={String}/> {active.length === 1 ? tm.canSignInOne : tm.canSignInMany}
        </p>
        <Button variant="accent" icon="plus" disabled={pending} onClick={() => { setResult(null); setInviteOpen(true); }}>
          {tm.add}
        </Button>
      </div>

      <AdminToolbar segmentedSort list={list} label={t.team}/>
      {!!staff.length && !visible.length && <p role="status" className="admin-list-fade">{t.empty}</p>}
      {!staff.length && <AdminState icon="team" title={tm.emptyTitle} body={tm.emptyBody} action={<Button onClick={() => {setResult(null);setInviteOpen(true);}}>{tm.add}</Button>}/>}
      <AnimatedRows as="ul" className="mb-5 grid min-w-0 grid-cols-1 gap-2.5" items={resultPage.rows.filter(person => person.active)}
        getKey={person => person.id} setKey={resultPage.page} exit reorder rowClassName={() => "min-w-0"}>
        {card}
      </AnimatedRows>

      <Appear show={inactive.length > 0} from="none">
        <p className="mb-2 text-sm font-medium text-slate-500">{tm.offSection}</p>
        <AnimatedRows as="ul" className="mb-5 grid min-w-0 grid-cols-1 gap-2.5" items={inactive}
          getKey={person => person.id} setKey={resultPage.page} exit reorder rowClassName={() => "min-w-0"}>
          {card}
        </AnimatedRows>
      </Appear>

      <Pager list={list} result={resultPage}/>
      <p className="flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-xs font-normal text-slate-600">
        <AdminIcon name="security" className="mt-0.5 shrink-0 text-slate-400" size={16} />
        {tm.privacy}
      </p>

      {invitePresent && <InviteSheet
        open={inviteOpen}
        error={workingKey === "invite" && result && !result.ok ? result.message : null}
        pending={pending && workingKey === "invite"}
        onClose={() => setInviteOpen(false)}
        onInvite={(name, email, inviteRole) =>
          run(() => inviteStaffAction(name, email, inviteRole), () => setInviteOpen(false))
        }
      />}
    </>
  );
}

function StaffCard({
  person,
  isYou,
  workingKey,
  pending,
  activeState,
  onRole,
  onActive,
}: {
  person: StaffMember;
  isYou: boolean;
  workingKey: string;
  pending: boolean;
  activeState: "idle" | "busy" | "done" | "failed";
  onRole: (role: Role) => void;
  onActive: (active: boolean) => void;
}) {
  // The last Owner and your own account are the two cards without controls.
  // Both are refused by the database anyway; not drawing the button is the
  // difference between a rule and a trap.
  const locked = person.isLastOwner || isYou;
  const dict = useToolbarCopy();
  const tm = dict.admin.team;
  const roles = dict.adminToolbar;

  return (
    <Card className={`p-4 ${person.active ? "" : "opacity-60"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-full [overflow-wrap:anywhere]">
          <p className="text-base font-medium text-slate-900">
            {person.name}
            {isYou && <span className="ml-2 text-xs font-medium text-slate-400">{tm.you}</span>}
          </p>
          <p title={person.email ?? undefined} className="text-sm font-normal text-slate-500">{person.email ?? tm.noEmail}</p>
          <p className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge tone={person.role === "owner" ? "good" : "neutral"}>
              {roles[person.role]}
            </Badge>
            {!person.active && <Badge tone="warn">{tm.offBadge}</Badge>}
            {!person.hasLogin && <Badge tone="warn">{tm.notSignedIn}</Badge>}
            {person.isLastOwner && <Badge tone="info">{tm.onlyOwner}</Badge>}
          </p>
          <p className="mt-1 text-[11px] font-medium text-slate-400">
            <LastSeen last={person.lastSeenAt} />
          </p>
        </div>
      </div>

      {!locked && (
        <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2">
          <label className="block min-w-0">
            <span className="mb-1 block text-xs font-medium text-slate-500">{tm.whatCan}</span>
            <GlideSelect ariaLabel={fill(tm.roleFor, { name: person.name })} value={person.role} disabled={pending || !person.active}
              busy={pending && workingKey === `${person.id}:role`} onChange={value => onRole(value as Role)} className="w-full"
              options={[{value:"order_staff",label:roles.order_staff},{value:"manager",label:roles.manager},{value:"owner",label:roles.owner}]}/>

          </label>

          <div className="flex items-end">
            <Button
              state={activeState}
              variant={person.active ? "danger" : "secondary"}
              full
              disabled={pending}
              onClick={() => onActive(!person.active)}
            >
              {person.active ? tm.switchOff : tm.switchOn}
            </Button>
          </div>
        </div>
      )}

      {person.isLastOwner && (
        <p className="mt-3 border-t border-slate-100 pt-3 text-xs font-normal text-slate-500">
          {tm.lastOwnerNote}
        </p>
      )}
    </Card>
  );
}

function InviteSheet({
  open,
  error,
  pending,
  onClose,
  onInvite,
}: {
  open: boolean;
  error: string | null;
  pending: boolean;
  onClose: () => void;
  onInvite: (name: string, email: string, role: Role) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("order_staff");
  const dict = useToolbarCopy();
  const tm = dict.admin.team;

  return (
    <Sheet open={open} busy={pending} error={error} onClose={onClose} title={tm.inviteTitle}>
      <div className="space-y-4">
        <Field label={tm.theirName} hint={tm.theirNameHint}>
          <input
            disabled={pending}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClass}
            placeholder={tm.namePlaceholder}
          />
        </Field>

        <Field label={tm.theirEmail} hint={tm.theirEmailHint}>
          <input
            value={email}
            disabled={pending}
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            inputMode="email"
            autoCapitalize="none"
            className={inputClass}
            placeholder="name@example.com"
          />
        </Field>

        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-900">{tm.whatCanThey}</p>
          <div className="grid gap-2">
            {(["order_staff", "manager"] as const).map((option) => (
              <button
                key={option}
                type="button"
                disabled={pending}
                onClick={() => setRole(option)}
                aria-pressed={role === option}
                className={`flex min-h-14 items-center justify-between gap-2 rounded-xl border-2 px-4 py-2 text-left transition-colors ${
                  role === option
                    ? "border-brand-500 bg-brand-50"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <span>
                  <span className="block text-sm font-medium text-slate-900">
                    {dict.adminToolbar[option]}
                  </span>
                  <span className="block text-xs font-normal text-slate-500">
                    {option === "order_staff" ? tm.orderStaffHint : tm.managerHint}
                  </span>
                </span>
                {role === option && <AdminIcon name="check" className="text-brand-600" size={16} />}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs font-normal text-slate-500">
            {tm.ownerNote}
          </p>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="secondary" disabled={pending} onClick={onClose} full>
            {dict.admin.common.cancel}
          </Button>
          <Button busy={pending}
            variant="accent"
            full
            disabled={pending || name.trim().length < 2 || email.trim() === ""}
            onClick={() => onInvite(name, email, role)}
          >
            {error ? dict.admin.settings.retry : tm.addThem}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

function LastSeen({ last }: { last: string | null }) {
  const locale = useLocale().locale;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now === null ? "…" : activityLabel(last, now, locale);
}
