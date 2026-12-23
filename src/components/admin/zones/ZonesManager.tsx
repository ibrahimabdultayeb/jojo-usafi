"use client";

import { AdminState } from "../AdminState";
import { useAdminToast } from "../motion/Toast";
import { NoticeSlot, useFlash, useG2Copy } from "../settings/motion-parts";
import { Appear } from "../motion/Appear";
import { Collapse } from "../motion/Collapse";
import { AnimatedRows } from "@/components/admin/motion/AnimatedRows";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Field, SaveState, Sheet, Toggle, inputClass, useSheetPresence } from "@/components/admin/ui";
import { parseMoneyInput } from "@/lib/domain/money";
import { CURRENCY_LABEL, formatTsh } from "@/lib/admin/format";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { can, type Role } from "@/lib/admin/permissions";
import { saveZoneAction, type ZonePatch } from "@/lib/admin/actions";
import type { AdminZoneRow } from "@/lib/admin/orders";
import { DEFAULT_ZONE_FEE } from "@/lib/admin/model";
import { useAdminCopy, useAdminLocale } from "@/components/admin/AdminLocale";
import { fill } from "@/lib/i18n";

/**
 * Delivery zones.
 *
 * A zone is four decisions — name, fee, free or not, on or off — so the editor
 * is four controls and nothing else. Turning on Free delivery visibly disables
 * the fee rather than hiding it, so it is obvious the fee is being ignored
 * rather than lost.
 *
 * These are the real zones checkout quotes from. A fee changed here is the fee
 * the next customer is charged, which is why the list says so out loud.
 */

/** A zone the editor has not saved yet. `id` is null until the database gives one. */
type ZoneDraft = ZonePatch & { id: string | null; updatedAt?: string; isDevelopmentFixture: boolean };

const toDraft = (zone: AdminZoneRow): ZoneDraft => ({
  id: zone.id,
  updatedAt: zone.updatedAt,
  name: zone.name,
  feeTzs: zone.feeTzs,
  freeDelivery: zone.freeDelivery,
  active: zone.active,
  sortPriority: zone.sortPriority,
  isDevelopmentFixture: zone.isDevelopmentFixture,
});

export function ZonesManager({ zones, role }: { zones: AdminZoneRow[]; role: Role }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<ZoneDraft | null>(null);
  const [activating, setActivating] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const editorPresent = useSheetPresence(editorOpen);
  const inFlight = useRef(false);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [problem, setProblem] = useState<string | null>(null);
  const { toast } = useAdminToast();
  const copy = useG2Copy();
  const dict = useAdminCopy();
  const t = dict.admin.zones;
  const locale = useAdminLocale();
  const [flashed, flash] = useFlash();
  // The saved row glows once the refreshed list arrives (a new zone only has an id by then).
  const glowNext = useRef<{ id: string | null; name: string; known: Set<string> } | null>(null);
  useEffect(() => {
    const target = glowNext.current;
    if (!target) return;
    const row = target.id ? zones.find(z => z.id === target.id)
      : zones.find(z => !target.known.has(z.id) && z.name === target.name.trim());
    if (!row) return;
    glowNext.current = null;
    flash([row.id]);
  }, [zones, flash]);

  // A new draft must cancel the previous success timer, including on a fast failed save.
  useEffect(() => {
    if (save !== "saved") return;
    const timer = window.setTimeout(() => setSave("idle"), 3000);
    return () => window.clearTimeout(timer);
  }, [save]);

  const mayEdit = can(role, "delivery.manage");

  function edit(draft: ZoneDraft, activate = false) {
    setActivating(activate);
    setProblem(null);
    setSave("idle");
    setEditing(draft);
    setEditorOpen(true);
  }

  function upsert(draft: ZoneDraft) {
    if (inFlight.current) return;
    inFlight.current = true;
    setSave("saving");
    setProblem(null);
    startTransition(async () => {
      const patch: ZonePatch = {
        name: draft.name,
        feeTzs: draft.feeTzs,
        freeDelivery: draft.freeDelivery,
        active: draft.active,
        sortPriority: draft.sortPriority,
      };
      let result;
      try { result = await saveZoneAction(draft.id, patch, draft.updatedAt, activating); } catch {
        setSave("failed");
        setProblem(dict.adminProduct.saveFailed);
        return;
      } finally {
        inFlight.current = false;
      }
      if (result.ok) {
        setSave("saved");
        setEditorOpen(false);
        toast({ message: activating ? copy.zoneActivated : copy.zoneSaved });
        glowNext.current = { id: draft.id, name: draft.name, known: new Set(zones.map(z => z.id)) };
        router.refresh();
      } else {
        setSave("failed");
        setProblem(result.message);
      }
    });
  }

  function newZone(): ZoneDraft {
    return {
      id: null,
      name: "",
      feeTzs: DEFAULT_ZONE_FEE,
      freeDelivery: false,
      active: false,
      sortPriority: zones.length + 1,
      isDevelopmentFixture: false,
    };
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SaveState state={save} />
        {mayEdit && (
          <Button variant="accent" icon="plus" disabled={pending} onClick={() => edit(newZone())}>
            {t.add}
          </Button>
        )}
      </div>

      <NoticeSlot message={!editorOpen ? problem : null} gap="pb-3"/>

      {!zones.length && <AdminState icon="deliveryZones" title={t.emptyTitle} body={t.emptyBody} action={mayEdit ? <Button onClick={() => edit(newZone())}>{t.add}</Button> : undefined}/>}
      {/* Keyed rows: new zones enter, removed ones fold away, a changed position glides. */}
      <AnimatedRows as="ul" className="grid gap-2.5" items={zones} getKey={zone => zone.id} exit reorder
        rowClassName={zone => flashed.has(zone.id) ? "g2-flash-row" : ""}>
        {(zone, index) => (
            <Card className={`p-4 transition-opacity ${zone.active ? "" : "opacity-80"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-medium text-slate-900">
                    {zone.name || t.untitled}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5">
                    {/* Keyed by state so a change cross-fades instead of swapping. */}
                    {zone.freeDelivery ? (
                      <Badge key="free" className="g2-fade" tone="good">{t.free}</Badge>
                    ) : (
                      <Badge key={"fee" + zone.feeTzs} className="g2-fade" tone="neutral">{formatTsh(zone.feeTzs)}</Badge>
                    )}
                    {zone.active ? <Badge key="on" className="g2-fade" tone="info">{t.active}</Badge>
                      : <Badge key="off" className="g2-fade" tone="warn">{t.off}</Badge>}
                    {/* Placeholder areas are marked, never quietly passed off as real. */}
                    {zone.isDevelopmentFixture && <Badge tone="warn">{t.example}</Badge>}
                    <span className="text-xs font-medium text-slate-400">{fill(t.shows, { position: locale === "en"
                      ? `${index + 1}${index + 1 === 1 ? "st" : index + 1 === 2 ? "nd" : index + 1 === 3 ? "rd" : "th"}`
                      : String(index + 1) })}
                    </span>
                  </p>
                </div>
                {mayEdit && (
                  <div className="flex flex-wrap gap-2">
                    {!zone.active && (
                      <Button variant="accent" disabled={pending} onClick={() => edit(toDraft(zone), true)}>
                        {t.activate}
                      </Button>
                    )}
                    <Button listOpener variant="secondary" disabled={pending} onClick={() => edit(toDraft(zone))}>
                      {t.edit}
                    </Button>
                  </div>
                )}
              </div>
            </Card>
        )}
      </AnimatedRows>

      <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-100 p-3 text-xs font-normal text-slate-600">
        <AdminIcon name="info" className="mt-0.5 shrink-0 text-slate-400" size={16} />
        {t.note}
      </p>

      {editorPresent && editing && activating && (
        <Sheet open={editorOpen} busy={pending} error={problem} onClose={() => setEditorOpen(false)} title={t.activateTitle}>
          <div className="space-y-4">
            <p className="font-medium [overflow-wrap:anywhere]">{editing.name}</p>
            <p>{editing.freeDelivery ? t.free : formatTsh(editing.feeTzs)}</p>
            <p>{t.activateBody}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="secondary" disabled={pending} onClick={() => setEditorOpen(false)}>{t.keepInactive}</Button>
              <Button variant="accent" busy={pending} disabled={pending}
                onClick={() => upsert({ ...editing, active: true })}>
                {save === "failed" ? dict.admin.settings.retry : t.activate}
              </Button>
            </div>
          </div>
        </Sheet>
      )}
      {editorPresent && editing && !activating && (
        <ZoneEditor key={editing.id ?? "new"} open={editorOpen} zone={editing} pending={pending} failed={save === "failed"} problem={problem} onCancel={() => setEditorOpen(false)} onSave={upsert} />
      )}
    </>
  );
}

function ZoneEditor({
  open,
  zone,
  pending,
  failed,
  problem,
  onCancel,
  onSave,
}: {
  open: boolean;
  zone: ZoneDraft;
  pending: boolean;
  failed: boolean;
  problem: string | null;
  onCancel: () => void;
  onSave: (zone: ZoneDraft) => void;
}) {
  const dict = useAdminCopy();
  const t = dict.admin.zones;
  const [draft, setDraft] = useState(zone);
  const [feeInput, setFeeInput] = useState(String(zone.feeTzs));
  const [priorityInput, setPriorityInput] = useState(String(zone.sortPriority));
  const fee = parseMoneyInput(feeInput);
  const priorityValid = /^\d+$/.test(priorityInput.trim()) && Number(priorityInput) <= 2_147_483_647;
  const invalidFee = !draft.freeDelivery && !fee.ok;
  const fieldProblem = invalidFee && !fee.ok ? fee.reason : !priorityValid ? dict.admin.messages.zonePosition : null;
  const isNew = zone.id === null;
  // Keep the last message while the slot closes.
  const [shownProblem, setShownProblem] = useState(fieldProblem);
  if (fieldProblem && fieldProblem !== shownProblem) setShownProblem(fieldProblem);

  return (
    <Sheet open={open} busy={pending} error={problem} onClose={onCancel} title={isNew ? t.addTitle : fill(t.editTitle, { name: zone.name })}>
      <div className="space-y-4">
        {draft.isDevelopmentFixture && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-900">
            {t.fixture}
          </p>
        )}

        <Field label={t.areaName} hint={t.areaNameHint}>
          <input
            disabled={pending}
            maxLength={60}
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            placeholder={t.areaPlaceholder}
            className={inputClass}
          />
        </Field>

        <Field
          label={t.fee}
          hint={draft.freeDelivery ? t.feeFree : fill(t.feeStart, { fee: formatTsh(DEFAULT_ZONE_FEE) })}
        >
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-medium text-slate-400">
              {CURRENCY_LABEL}
            </span>
            <input
              value={draft.freeDelivery ? "" : feeInput}
              onChange={(e) => setFeeInput(e.target.value)}
              disabled={draft.freeDelivery || pending}
              aria-invalid={invalidFee}
              inputMode="numeric"
              placeholder={draft.freeDelivery ? t.noCharge : undefined}
              className={`${inputClass} pl-12 tabular-nums`}
            />
          </div>
        </Field>

        <Toggle
          label={t.free}
          disabled={pending}
          hint={t.freeHint}
          checked={draft.freeDelivery}
          onChange={(v) => setDraft({ ...draft, freeDelivery: v })}
        />

        {zone.active ? <Toggle
          label={t.active}
          disabled={pending}
          hint={draft.active ? t.activeOn : t.activeOff}
          checked={draft.active}
          onChange={(v) => setDraft({ ...draft, active: v })}
        /> : <p>{t.hiddenNew}</p>}

        <Field label={t.position} hint={t.positionHint}>
          <input
            value={priorityInput}
            onChange={(e) => setPriorityInput(e.target.value)}
            disabled={pending}
            aria-invalid={!priorityValid}
            inputMode="numeric"
            className={`${inputClass} tabular-nums`}
          />
        </Field>

        {/* Opens its own space and rises in, instead of pushing the buttons down in one jump. */}
        <Collapse open={!!fieldProblem} className="my-0">
          <Appear show={!!fieldProblem} from="top">
            <p role="alert" className="pb-4 text-sm font-medium text-rose-700">{shownProblem}</p>
          </Appear>
        </Collapse>

        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="secondary" disabled={pending} onClick={onCancel} full>
            {dict.admin.common.cancel}
          </Button>
          <Button busy={pending}
            variant="accent"
            onClick={() => { if (!fieldProblem) onSave({ ...draft, feeTzs: draft.freeDelivery ? 0 : fee.ok ? fee.value : 0, sortPriority: Number(priorityInput) }); }}
            disabled={draft.name.trim().length < 2 || !!fieldProblem || pending}
            full
          >
            {failed ? dict.admin.settings.retry : isNew ? t.saveInactive : t.saveChanges}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
