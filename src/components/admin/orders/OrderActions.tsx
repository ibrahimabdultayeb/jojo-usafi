"use client";

import { useEffect, useState, useTransition, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ADMIN_DURATION_MS, ADMIN_EASE, ADMIN_SHIFT_PX, seconds } from "../motion/tokens";
import { Appear } from "../motion/Appear";
import { Collapse } from "../motion/Collapse";
import { GlideIndicator } from "../motion/GlideIndicator";
import { useAdminToast } from "../motion/Toast";
import { STAGE_TONE } from "@/lib/admin/model";
import "./orders-motion.css";

import { useToolbarCopy } from "../toolbar/useAdminList";
import { AdminNotice } from "../AdminState";
import { useRouter } from "next/navigation";
import { Badge, Button, Field, PrimaryAction, Sheet, useSheetPresence, inputClass } from "@/components/admin/ui";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { formatTsh } from "@/lib/admin/format";
import { can, type Role } from "@/lib/admin/permissions";
import {
  advanceOrderAction,
  amendOrderAction,
  cancelOrderAction,
  completeOrderAction,
  failDeliveryAction,
  type ActionResult,
} from "@/lib/admin/actions";
import { AmendSheet, type AmendableProduct } from "@/components/admin/orders/AmendSheet";
import {
  CANCELLATION_REASONS,
  DELIVERY_FAILURE_REASONS,
  nextOrderAction,
  orderTotals,
  type AdminOrder,
  type OrderStage,
} from "@/lib/admin/model";

/** A stored English reason, shown in the admin's language (the record keeps the English). */
function reasonLabel(reason: string, english: readonly string[], shown: readonly string[]) {
  const index = english.indexOf(reason);
  return index >= 0 ? shown[index] ?? reason : reason;
}

export function OrderSteps({ stage, path }: { stage: OrderStage; path: OrderStage[] }) {
  const t = useToolbarCopy().admin;
  const current = path.indexOf(stage);
  return <ol className="admin-card admin-order-steps order-progress" aria-label={t.order.progress}>
    {path.map((step, index) => <li key={step} data-done={index < current}
      aria-current={step === stage ? "step" : undefined}>{t.stages[step]}</li>)}
    <GlideIndicator active={stage} selector='[aria-current="step"]' className="order-marker" />
  </ol>;
}

function Swap({ text }: { text: string }) {
  const reduced = useReducedMotion();
  const shift = reduced ? 0 : ADMIN_SHIFT_PX;
  const duration = seconds(reduced ? ADMIN_DURATION_MS.quick : ADMIN_DURATION_MS.base);
  return <span className="order-swap">
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span key={text} initial={{ opacity: 0, y: shift }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration, ease: ADMIN_EASE.out }}
        exit={{ opacity: 0, y: -shift, transition: {
          duration: reduced ? duration : seconds(ADMIN_DURATION_MS.exit), ease: ADMIN_EASE.in,
        } }}>
        {text}
      </motion.span>
    </AnimatePresence>
  </span>;
}

export function OrderBadge({ stage }: { stage: OrderStage }) {
  // Keep the actual badge a direct flex item. Extra boxes change text rasterization.
  const stages = useToolbarCopy().admin.stages;
  const [last, setLast] = useState(stage);
  const [leaving, setLeaving] = useState<OrderStage | null>(null);
  if (last !== stage) {
    setLeaving(last);
    setLast(stage);
  }
  return <>
    {leaving && <span aria-hidden="true" className="order-badge-out" key={leaving}
      onAnimationEnd={() => setLeaving(null)}>
      <Badge tone={STAGE_TONE[leaving]}>{stages[leaving]}</Badge>
    </span>}
    <Badge className={leaving ? "order-badge-in" : ""} tone={STAGE_TONE[stage]}>{stages[stage]}</Badge>
  </>;
}

/**
 * The order's actions.
 *
 * One obvious next action, sized so it is the first thing a thumb finds. The
 * two ways an order can go wrong live below it, visibly secondary, and both
 * demand a reason before they will complete.
 *
 * Every button here calls a tested server operation. None of them computes
 * anything: reservation maths, transition legality and the payment rules live
 * in the database, so the screen cannot disagree with the shop.
 */
/**
 * The four stages during which what is in the box is still a decision rather
 * than a physical fact. Repeated from `jojo_amend_order`, which refuses every
 * other stage regardless — this list decides what the screen OFFERS, never
 * what is allowed.
 */
const AMENDABLE: readonly OrderStage[] = ["new", "awaiting_confirmation", "confirmed", "preparing"];

export function OrderActions({
  order,
  role,
  catalogue = [],
  details,
  sidebar,
}: {
  order: AdminOrder;
  role: Role;
  catalogue?: readonly AmendableProduct[];
  details?: ReactNode;
  sidebar?: ReactNode;
}) {
  const router = useRouter();
  const dict = useToolbarCopy();
  const delivery = dict.adminDelivery;
  const t = dict.admin.order;
  const [transitioning, startTransition] = useTransition();
  const inFlight = useRef(false);
  const [workingKey, setWorkingKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [failedOpen, setFailedOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [amendOpen, setAmendOpen] = useState(false);
  const cancelPresent = useSheetPresence(cancelOpen);
  const failedPresent = useSheetPresence(failedOpen);
  const payPresent = useSheetPresence(payOpen);
  const amendPresent = useSheetPresence(amendOpen);
  // The stage comes from the server on every render. Keeping a local copy would
  // mean the screen could disagree with the database about what happened, which
  // is exactly the disagreement these operations exist to prevent.
  const stage: OrderStage = order.stage;
  const writtenOff = stage === "delivery_failed" && order.stockReservationReleased;
  const next = nextOrderAction(order);
  const mayCancel = stage !== "completed" && stage !== "cancelled" && stage !== "out_for_delivery";
  const mayFailDelivery = stage === "out_for_delivery";
  const mayAmend = AMENDABLE.includes(stage) && can(role, "orders.advance");

  const { toast, copy } = useAdminToast();
  const grid = useRef<HTMLDivElement>(null);
  const attempt = useRef(0);
  const [receipt, setReceipt] = useState<{
    message: string; matches: (fresh: AdminOrder) => boolean; close?: () => void; refreshed?: boolean;
  } | null>(null);
  // Own the request state independently of React's route transition. The
  // server action already schedules the new tree, so don't hold it inside
  // another async transition while waiting for its result.
  const [saving, setSaving] = useState(false);
  const pending = saving || transitioning || receipt !== null;
  const [done, setDone] = useState(false);

  // The action can finish seconds before the route refresh commits. Never
  // display a receipt against the old server-rendered step or amended lines.
  useEffect(() => {
    if (transitioning || !receipt) return;
    if (!receipt.matches(order)) {
      // Server actions already revalidate this route. Only request another
      // payload if the committed action response did not contain the change.
      if (!receipt.refreshed) {
        startTransition(() => {
          setReceipt({ ...receipt, refreshed: true });
          router.refresh();
        });
        return;
      }
      const version = attempt.current;
      setError(copy.failed);
      setReceipt(null);
      inFlight.current = false;
      toast({ message: copy.failed, error: true, retry: () => {
        if (!grid.current || version !== attempt.current || inFlight.current) return;
        inFlight.current = true;
        setError(null);
        setReceipt(receipt);
        startTransition(() => router.refresh());
      } });
      return;
    }
    inFlight.current = false;
    receipt.close?.();
    setReceipt(null);
    setDone(true);
    toast({ message: receipt.message });
  }, [transitioning, receipt, order, toast, copy, router]);

  useEffect(() => {
    // Secondary and sheet actions temporarily disable the primary button.
    // Focus it only once the enabled control is committed.
    if (!done || pending) return;
    const primary = grid.current?.querySelector<HTMLElement>(".admin-primary-action");
    (primary ?? grid.current)?.focus({ preventScroll: true });
  }, [done, pending]);

  async function run(operation: () => Promise<ActionResult>, matches: (fresh: AdminOrder) => boolean,
    key = "advance", close?: () => void) {
    if (inFlight.current || pending) return;
    inFlight.current = true;
    const version = ++attempt.current;
    setError(null);
    setDone(false);
    setWorkingKey(key);
    function fail(message: string) {
      inFlight.current = false;
      setError(message);
      // Re-enter through the current control, preserving validation and permissions.
      toast({ message, error: true, retry: () => {
        if (grid.current?.dataset.orderStage !== stage || version !== attempt.current) return;
        const selector = key === "advance" ? ".admin-primary-action" : ".order-retry-" + key;
        const control = document.querySelector<HTMLButtonElement>(selector);
        control?.focus();
        control?.click();
      } });
    }
    setSaving(true);
    try {
      const result = await operation();
      if (!result.ok) return fail(result.message);
      setReceipt({ message: result.message, matches, close });
    } catch {
      fail(dict.adminProduct.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  function advance() {
    if (!next) return;
    // Completing always asks for the payment first: an order must never reach
    // Completed without a record of what was actually collected.
    if (next.becomes === "completed") {
      setError(null);
      setPayOpen(true);
      return;
    }
    const retryAt = stage === "delivery_failed" ? order.failedAt : undefined;
    run(() => advanceOrderAction(order.id, next.becomes, retryAt ?? undefined), fresh => fresh.stage === next.becomes);
  }

  return (
    <>
      <div className="admin-detail-grid" ref={grid} tabIndex={-1} data-order-stage={stage} data-order-saving={saving || undefined}>
        <div className="admin-stack">
          {next && can(role, "orders.advance") && <section className="admin-card admin-next-step">
            <p className="admin-eyebrow">{t.nextStep}</p>
            <div><p><Swap text={stage === "delivery_failed" ? delivery.next : stage === "new" || stage === "awaiting_confirmation" ? t.hintConfirm : stage === "confirmed" ? t.hintPick : stage === "preparing" ? t.hintHandOver : t.hintComplete} /></p>
            <PrimaryAction state={pending && workingKey === "advance" ? "busy" : error && workingKey === "advance" ? "failed" : done ? "done" : "idle"} onClick={advance} disabled={pending}><Swap text={stage === "delivery_failed" ? delivery.retry : dict.admin.nextAction[stage as keyof typeof dict.admin.nextAction] ?? next.label} /></PrimaryAction></div>
            <Appear show={!!error && !payOpen && !amendOpen && !cancelOpen && !failedOpen}><AdminNotice>{error}</AdminNotice></Appear>
          </section>}
          {writtenOff && <p className="admin-exception">{delivery.lostNext}</p>}
          {details}
        </div>
        <div className="admin-stack">
          {sidebar}
          {(mayAmend || mayCancel || mayFailDelivery) && <section className="admin-card p-4"><p className="admin-eyebrow">{t.otherActions}</p><div className="flex flex-col gap-2">
            {stage === "new" && can(role,"orders.advance") && <Button className="order-retry-awaiting" state={workingKey !== "awaiting" ? "idle" : pending ? "busy" : error ? "failed" : "idle"} variant="quiet" icon="toConfirm" disabled={pending} onClick={()=>run(()=>advanceOrderAction(order.id,"awaiting_confirmation"), fresh => fresh.stage === "awaiting_confirmation", "awaiting")}>{t.awaitConfirmation}</Button>}
            {mayAmend && <Button variant="quiet" icon="edit" disabled={pending} onClick={()=>{setError(null);setAmendOpen(true);}}>{t.amend}</Button>}
            {mayCancel && can(role,"orders.cancel") && <Button variant="danger" icon="cancelled" disabled={pending} onClick={()=>{setError(null);setCancelOpen(true);}}>{t.cancel}</Button>}
            {mayFailDelivery && can(role,"orders.cancel") && <Button variant="danger" icon="deliveryFailed" disabled={pending} onClick={()=>{setError(null);setFailedOpen(true);}}>{t.failed}</Button>}
          </div></section>}
        </div>
      </div>


      {cancelPresent && <CancelSheet
        open={cancelOpen}
        explanation={writtenOff ? delivery.cancelLost : delivery.cancelHeld}
        pending={pending}
        error={error}
        onClose={() => setCancelOpen(false)}
        onConfirm={(reason) => run(() => cancelOrderAction(order.id, reason), fresh => fresh.stage === "cancelled", "cancel", () => setCancelOpen(false))}
      />}

      {failedPresent && <DeliveryFailedSheet
        open={failedOpen}
        pending={pending}
        error={error}
        onClose={() => setFailedOpen(false)}
        onConfirm={(reason, returned) =>
          run(() => failDeliveryAction(order.id, returned, reason), fresh => fresh.stage === "delivery_failed", "failed", () => setFailedOpen(false))
        }
      />}

      {/*
        Unmounted after its exit finishes, so every amendment starts from what the
        order says NOW. A sheet that stayed mounted would reopen showing the
        draft from the last time somebody changed their mind.
      */}
      {mayAmend && amendPresent && (
        <AmendSheet
          open={amendOpen}
          order={order}
          catalogue={catalogue}
          pending={pending}
          error={error}
          onClose={() => setAmendOpen(false)}
          onConfirm={(lines, reason) =>
            run(() => amendOrderAction(order.id, lines, reason), fresh => fresh.lines.length === lines.length && lines.every(line =>
              fresh.lines.some(item => item.sku === line.sku && item.quantity === line.quantity)), "amend", () => setAmendOpen(false))
          }
        />
      )}

      {payPresent && <PaymentSheet
        open={payOpen}
        pending={pending}
        error={error}
        order={order}
        onClose={() => setPayOpen(false)}
        onConfirm={(method, reference) =>
          run(
            () => completeOrderAction(order.id, method === "Digital" ? "digital" : "cash", reference),
            fresh => fresh.stage === "completed", "payment", () => setPayOpen(false),
          )
        }
      />}
    </>
  );
}

/* -------------------------------------------------------------- sheets */

function CancelSheet({
  explanation,
  open,
  onClose,
  onConfirm,
  pending,
  error,
}: {
  open: boolean;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  explanation: string;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const needsNote = reason === "Other";
  const t = useToolbarCopy().admin.order;

  return (
    <Sheet open={open} onClose={onClose} busy={pending} title={t.cancelTitle}>
      <p className="mb-4 text-sm font-medium text-slate-600">
        {explanation}
      </p>

      <div className="mb-4 grid gap-2">
        {CANCELLATION_REASONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setReason(option)}
            aria-pressed={reason === option}
            className={`flex min-h-12 items-center justify-between rounded-xl border-2 px-4 text-left text-sm font-bold transition-colors ${
              reason === option
                ? "border-brand-500 bg-brand-50 text-brand-900"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {reasonLabel(option, CANCELLATION_REASONS, t.cancelReasons)}
            {reason === option && <AdminIcon name="check" className="text-brand-600" size={16} />}
          </button>
        ))}
      </div>

      <Collapse open={needsNote}>
        <div className="mb-4">
          <Field label={t.whatHappened}>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={inputClass}
              placeholder={t.notePlaceholder}
            />
          </Field>
        </div>
      </Collapse>

      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="secondary" onClick={onClose} full>
          {t.keep}
        </Button>
        <Button
          variant="danger"
          full
          disabled={!reason || (needsNote && note.trim().length === 0)}
          state={pending ? "busy" : error ? "failed" : "idle"} className="order-retry-cancel"
          onClick={() => onConfirm(needsNote ? `${reason}: ${note.trim()}` : reason)}
        >
          {t.cancel}
        </Button>
      </div>
      <Appear show={!!error} className="mt-4"><AdminNotice>{error}</AdminNotice></Appear>
    </Sheet>
  );
}

function DeliveryFailedSheet({
  open,
  onClose,
  onConfirm,
  pending,
  error,
}: {
  open: boolean;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (reason: string, returned: boolean) => void;
}) {
  const [reason, setReason] = useState("");
  const dict = useToolbarCopy();
  const delivery = dict.adminDelivery;
  const t = dict.admin.order;
  const [returned, setReturned] = useState<boolean | null>(null);

  return (
    <Sheet open={open} onClose={onClose} busy={pending} title={t.failedTitle}>
      <div className="mb-4 grid gap-2">
        <p className="text-sm font-bold text-slate-900">{t.whatWrong}</p>
        {DELIVERY_FAILURE_REASONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setReason(option)}
            aria-pressed={reason === option}
            className={`flex min-h-12 items-center justify-between rounded-xl border-2 px-4 text-left text-sm font-bold transition-colors ${
              reason === option
                ? "border-brand-500 bg-brand-50 text-brand-900"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {reasonLabel(option, DELIVERY_FAILURE_REASONS, t.failureReasons)}
            {reason === option && <AdminIcon name="check" className="text-brand-600" size={16} />}
          </button>
        ))}
      </div>

      {/*
        The question that decides whether stock comes back. No default answer:
        guessing it wrong quietly loses or invents inventory.
      */}
      <Collapse open={open}>
      <div className="mb-4 rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-black text-amber-900">{t.returnedQuestion}</p>
        <p className="mt-1 text-xs font-medium text-amber-800">
          {delivery.choose}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setReturned(true)}
            aria-pressed={returned === true}
            className={`min-h-14 rounded-xl border-2 px-3 text-sm font-bold transition-colors ${
              returned === true ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-slate-800"
            }`}
          >
            {delivery.returned}
            <span className="mt-0.5 block text-[11px] font-semibold opacity-80">{delivery.reserved}</span>
          </button>
          <button
            type="button"
            onClick={() => setReturned(false)}
            aria-pressed={returned === false}
            className={`min-h-14 rounded-xl border-2 px-3 text-sm font-bold transition-colors ${
              returned === false ? "border-rose-600 bg-rose-600 text-white" : "border-slate-300 bg-white text-slate-800"
            }`}
          >
            {delivery.lost}
            <span className="mt-0.5 block text-[11px] font-semibold opacity-80">{delivery.writeOff}</span>
          </button>
        </div>
      </div>

      </Collapse>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="secondary" onClick={onClose} full>
          {dict.admin.common.goBack}
        </Button>
        <Button
          variant="danger"
          full
          disabled={!reason || returned === null}
          state={pending ? "busy" : error ? "failed" : "idle"} className="order-retry-failed"
          onClick={() => onConfirm(reason, returned === true)}
        >
          {dict.admin.common.save}
        </Button>
      </div>
      <Appear show={!!error} className="mt-4"><AdminNotice>{error}</AdminNotice></Appear>
    </Sheet>
  );
}

function PaymentSheet({
  open,
  order,
  onClose,
  onConfirm,
  pending,
  error,
}: {
  open: boolean;
  pending: boolean;
  error: string | null;
  order: AdminOrder;
  onClose: () => void;
  onConfirm: (method: string, reference: string) => void;
}) {
  const [method, setMethod] = useState<"Cash" | "Digital" | "">("");
  const [reference, setReference] = useState("");
  const needsReference = method === "Digital";
  const admin = useToolbarCopy().admin;
  const t = admin.order;

  return (
    <Sheet open={open} onClose={onClose} busy={pending} title={t.payTitle}>
      <div className="admin-payment-amount"><span>{t.amountToCollect}</span><strong>{formatTsh(orderTotals(order).total)}</strong></div>
      <p className="mb-4 text-sm font-medium text-slate-600">
        {t.chosePrefix} <span className="font-bold text-slate-900">{order.payment.preference === "Cash on delivery" ? t.preferenceCash : t.preferenceDigital}</span>.
        {" "}{t.recordActual}
      </p>

      <div className="mb-4 grid grid-cols-2 gap-2">
        {(["Cash", "Digital"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setMethod(option)}
            aria-pressed={method === option}
            className={`min-h-14 rounded-xl border-2 text-sm font-bold transition-colors ${
              method === option
                ? "border-brand-600 bg-brand-50 text-brand-900"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {option === "Cash" ? t.payCash : t.payDigital}
          </button>
        ))}
      </div>

      <Collapse open={needsReference}>
        <div className="mb-4">
          <Field label={t.referenceLabel} hint={t.referenceHint}>
            <input
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className={inputClass}
              placeholder={t.referencePlaceholder}
              inputMode="text"
            />
          </Field>
        </div>
      </Collapse>

      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="secondary" onClick={onClose} full>
          {t.notYet}
        </Button>
        <Button
          variant="accent"
          full
          disabled={!method || (needsReference && reference.trim().length === 0)}
          state={pending ? "busy" : error ? "failed" : "idle"} className="order-retry-payment"
          onClick={() => onConfirm(method, reference.trim())}
        >
          {admin.nextAction.out_for_delivery}
        </Button>
      </div>

      <p className="mt-3 flex items-start gap-2 text-xs font-medium text-slate-500">
        <AdminIcon name="info" size={16} className="mt-0.5 shrink-0 text-slate-400" />
        {t.completeWarning}
      </p>
      <Appear show={!!error} className="mt-4"><AdminNotice>{error}</AdminNotice></Appear>
    </Sheet>
  );
}
