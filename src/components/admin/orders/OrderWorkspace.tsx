"use client";

import { useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "@/components/ui/LoadingLink";
import { AdminIcon } from "../kit/AdminIcon";
import { DemoChip } from "@/components/admin/DemoChip";
import { Button, useSheetPresence } from "@/components/admin/ui";
import { useAdminLocale } from "@/components/admin/AdminLocale";
import { AdminNotice } from "../AdminState";
import { Appear } from "../motion/Appear";
import { useAdminToast } from "../motion/Toast";
import { PageHeader } from "../kit/PageHeader";
import { StatusChip } from "../kit/StatusMark";
import { useToolbarCopy } from "../toolbar/useAdminList";
import { fill } from "@/lib/i18n";
import { formatTsh, itemCount, whenExactly } from "@/lib/admin/format";
import { formatPhoneE164 } from "@/lib/domain/phone";
import { can, type Role } from "@/lib/admin/permissions";
import {
  advanceOrderAction, amendOrderAction, cancelOrderAction, completeOrderAction, failDeliveryAction, type ActionResult,
} from "@/lib/admin/actions";
import {
  CANCELLATION_REASONS, DELIVERY_FAILURE_REASONS, nextOrderAction, orderTotals, type AdminOrder, type OrderStage,
} from "@/lib/admin/model";
import { AmendSheet, type AmendableProduct } from "./AmendSheet";
import { CancelSheet, DeliveryFailedSheet, PaymentSheet } from "./OrderSheets";
import { UndoAdvance, useQuickAdvances } from "./QuickAdvance";
import { quickTarget } from "./delayedAdvance";
import { STAGE_PROGRESS, stageTone, telHref } from "./orderDetailModel";
import styles from "./OrderDetail.module.css";

/** The stages during which what is in the box is still a decision (mirrors `jojo_amend_order`). */
const AMENDABLE: readonly OrderStage[] = ["new", "awaiting_confirmation", "confirmed", "preparing"];
const order = (n: number) => ({ "--o": n }) as CSSProperties;

/** A stored English reason ("Other: …" keeps the note), shown in the admin's language. */
function shownReason(reason: string, shown: { cancelReasons: readonly string[]; failureReasons: readonly string[] }) {
  const [head, ...rest] = reason.split(": ");
  const index = CANCELLATION_REASONS.indexOf(head);
  const failure = DELIVERY_FAILURE_REASONS.indexOf(head);
  const label = index >= 0 ? shown.cancelReasons[index] : failure >= 0 ? shown.failureReasons[failure] : null;
  return label ? [label, ...rest].join(": ") : reason;
}

export interface OrderSlots {
  timeline: ReactNode; issues: ReactNode; items: ReactNode; history: ReactNode;
  customer: ReactNode; payment: ReactNode; notes: ReactNode;
}

/**
 * The single-order page (ADMIN-UI W3, docs/design/admin-mockups/order.html).
 *
 * Server-rendered cards arrive as slots; this component owns everything that
 * acts: the header (status follows a pending step), the one Next step, the
 * destructive actions and their sheets. Every action is an existing server
 * action, so permissions, versions and the Activity Log stay where they were.
 * "Start preparing" and "Send out for delivery" use the Orders list's guarded
 * five-second advance (Undo, keepalive flush on leave). Everything else runs
 * at once and is only reported as done once the refreshed order shows it.
 */
export function OrderWorkspace({ order: current, role, catalogue, openIssues, slots }: {
  order: AdminOrder; role: Role; catalogue: readonly AmendableProduct[]; openIssues: number; slots: OrderSlots;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const fromIssues = params.get("origin") === "order-issues";
  const origin = fromIssues ? "/admin/order-issues" : "/admin/orders";
  const query = new URLSearchParams(params.get("list") ?? "").toString();
  const back = query ? origin + "?" + query : origin;
  const dict = useToolbarCopy();
  const locale = useAdminLocale();
  const t = dict.admin.order;
  const delivery = dict.adminDelivery;
  const { toast, copy } = useAdminToast();
  const quick = useQuickAdvances();

  const stage = current.stage;
  const stageNow = useRef(stage);
  useEffect(() => { stageNow.current = stage; }, [stage]);
  const totals = orderTotals(current);
  const paid = current.payment.received;
  const preference = current.payment.preference === "Cash on delivery" ? t.preferenceCash : t.preferenceDigital;
  const waiting = stage === "new" || stage === "awaiting_confirmation";
  const writtenOff = stage === "delivery_failed" && current.stockReservationReleased;
  const next = nextOrderAction(current);
  const mayAdvance = can(role, "orders.advance");
  const mayCancel = can(role, "orders.cancel") && stage !== "completed" && stage !== "cancelled" && stage !== "out_for_delivery";
  const mayFail = can(role, "orders.cancel") && stage === "out_for_delivery";
  const mayAmend = mayAdvance && AMENDABLE.includes(stage);
  const target = quickTarget(stage, mayAdvance);
  const quickPending = quick.pending.get(current.id);
  const shownStage = quickPending?.target ?? stage;

  /* ---------------------------------------------------- immediate actions */

  const [transitioning, startTransition] = useTransition();
  const inFlight = useRef(false);
  const attempt = useRef(0);
  const [saving, setSaving] = useState(false);
  const [workingKey, setWorkingKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    message: string; matches: (fresh: AdminOrder) => boolean; close?: () => void; refreshed?: boolean;
  } | null>(null);
  const busy = saving || transitioning || receipt !== null || !!quickPending;

  const [cancelOpen, setCancelOpen] = useState(false);
  const [failedOpen, setFailedOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [amendOpen, setAmendOpen] = useState(false);
  const cancelPresent = useSheetPresence(cancelOpen);
  const failedPresent = useSheetPresence(failedOpen);
  const payPresent = useSheetPresence(payOpen);
  const amendPresent = useSheetPresence(amendOpen);
  const sheetOpen = cancelOpen || failedOpen || payOpen || amendOpen;

  // The action can finish before the route refresh commits. Never report a change
  // against the old server-rendered order.
  useEffect(() => {
    if (transitioning || !receipt) return;
    if (!receipt.matches(current)) {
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
        if (version !== attempt.current || inFlight.current) return;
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
    toast({ message: receipt.message });
  }, [transitioning, receipt, current, toast, copy, router]);

  /** Runs one server action. Resolves true once the server accepted it. */
  async function run(operation: () => Promise<ActionResult>, matches: (fresh: AdminOrder) => boolean,
    key: string, close?: () => void): Promise<boolean> {
    if (inFlight.current) return false;
    inFlight.current = true;
    const version = ++attempt.current;
    const from = stage;
    setError(null);
    setWorkingKey(key);
    const fail = (message: string) => {
      inFlight.current = false;
      setError(message);
      // Retry repeats the same request; the server re-checks permission and stage.
      toast({ message, error: true, retry: () => {
        if (version !== attempt.current || stageNow.current !== from) return;
        void run(operation, matches, key, close);
      } });
    };
    setSaving(true);
    try {
      const result = await operation();
      if (!result.ok) { fail(result.message); return false; }
      setReceipt({ message: result.message, matches, close });
      return true;
    } catch {
      fail(dict.adminProduct.saveFailed);
      return false;
    } finally {
      setSaving(false);
    }
  }
  /** For the hold buttons: settle on success, reject so the hold shows "not saved". */
  const confirmed = async (ok: Promise<boolean>) => { if (!(await ok)) throw new Error("not saved"); };

  function advance() {
    if (!next) return;
    // Completing always asks what was collected first.
    if (next.becomes === "completed") { setError(null); setPayOpen(true); return; }
    const retryAt = stage === "delivery_failed" ? current.failedAt ?? undefined : undefined;
    void run(() => advanceOrderAction(current.id, next.becomes, retryAt), fresh => fresh.stage === next.becomes, "advance");
  }

  /* ---------------------------------------------------------------- view */

  const nextLabel = stage === "delivery_failed" ? delivery.retry : dict.admin.nextAction[stage as keyof typeof dict.admin.nextAction] ?? next?.label;
  const hint = stage === "delivery_failed" ? delivery.next : waiting ? t.hintConfirm
    : stage === "confirmed" ? t.hintPick : stage === "preparing" ? t.hintHandOver : t.hintComplete;
  const items = itemCount(totals.items, locale);
  const body = waiting ? fill(t.confirmBody, { name: current.customer.name, phone: formatPhoneE164(current.customer.phone) })
    : stage === "confirmed" ? fill(t.pickBody, { items })
    : stage === "preparing" ? fill(t.handBody, { items, zone: current.delivery.zone })
    : stage === "out_for_delivery" && !paid ? fill(t.collectBody, { amount: formatTsh(totals.total), method: preference }) : null;
  const methodShown = (value: string) => value === "Cash" ? t.methodCash : value === "Mobile money" ? t.methodDigital : value;

  const primary = target
    ? quickPending?.saving ? <span className={styles.saving} role="status">{dict.admin.orders.saving}</span>
      : quickPending ? <UndoAdvance pending={quickPending} undo={() => quick.undo(current)} />
      : <Button variant="accent" disabled={busy} onClick={() => quick.start(current, target)}>{nextLabel}</Button>
    : <Button variant="accent" className="order-primary" disabled={busy && workingKey !== "advance"}
      state={workingKey === "advance" && (saving || receipt) ? "busy" : workingKey === "advance" && error ? "failed" : "idle"}
      onClick={advance}>{nextLabel}</Button>;

  return <div className={`admin-kit ${styles.page}`} data-admin-width="wide" data-order-stage={stage}>
    <div className={styles.headerWrap}>
      <PageHeader
        breadcrumb={<Link href={back} className={styles.back}><AdminIcon name="arrowLeft" size={16} />{fromIssues ? dict.admin.issues.title : dict.admin.orders.title}</Link>}
        title={current.number}
        description={<>
          <span className={styles.chips}>
            <StatusChip tone={stageTone(shownStage)} progress={STAGE_PROGRESS[shownStage]}>{dict.admin.stages[shownStage]}</StatusChip>
            {current.channel === "demo" && <DemoChip />}
            {openIssues > 0 && <a className={styles.issueChip} href="#order-issues"><AdminIcon name="orderIssues" size={16} />
              <span>{fill(openIssues === 1 ? t.openIssueOne : t.openIssueMany, { count: openIssues })}</span></a>}
          </span>
          <span className={styles.meta}>
            <span><AdminIcon name="placed" size={16} />{fill(t.placedOn, { when: whenExactly(current.placed, locale) })}</span>
            <span><AdminIcon name="package" size={16} />{items}</span>
            <span><AdminIcon name="money" size={16} /><b>{formatTsh(totals.total)}</b> · {paid ? fill(t.paidBy, { method: methodShown(paid.method).toLowerCase() }) : preference}</span>
            <span><AdminIcon name="deliveryZones" size={16} />{current.delivery.zone}</span>
          </span>
        </>}
        actions={mayAmend ? <Button variant="secondary" icon="edit" disabled={busy} onClick={() => { setError(null); setAmendOpen(true); }}>{t.amend}</Button> : undefined}
      />
    </div>

    <div className={styles.grid}>
      {slots.timeline}
      <div className={styles.main}>
        {next && mayAdvance && <section className={`${styles.card} ${styles.next}`} style={order(1)} aria-labelledby="order-next">
          <p className={styles.eyebrow}>{t.nextStep}</p>
          <h2 id="order-next">{hint}</h2>
          {body && <p>{body}</p>}
          <div className={styles.actions}>
            {primary}
            {(waiting || stage === "out_for_delivery" || stage === "delivery_failed") &&
              <a className={styles.callLink} href={telHref(current.customer.phone)}><AdminIcon name="phone" size={16} />{t.call}</a>}
            {stage === "new" && <Button variant="quiet" icon="toConfirm" disabled={busy}
              state={workingKey === "awaiting" && (saving || receipt) ? "busy" : workingKey === "awaiting" && error ? "failed" : "idle"}
              onClick={() => void run(() => advanceOrderAction(current.id, "awaiting_confirmation"), fresh => fresh.stage === "awaiting_confirmation", "awaiting")}>
              {t.awaitConfirmation}</Button>}
          </div>
          <Appear show={!!error && !sheetOpen} className="mt-4"><AdminNotice>{error}</AdminNotice></Appear>
        </section>}
        {(stage === "cancelled" || writtenOff) && <section className={`${styles.card} ${styles.stoppedCard}`} style={order(1)} aria-labelledby="order-stopped">
          <p className={styles.eyebrow}>{t.stopped}</p>
          <h2 id="order-stopped">{dict.admin.stages[stage]}</h2>
          {current.exceptionReason && <p>{shownReason(current.exceptionReason, t)}</p>}
          <p>{writtenOff ? delivery.lostNext : current.stockReservationReleased ? t.releasedNote : t.reviewNote}</p>
        </section>}
        {slots.issues}
        {slots.items}
        {slots.history}
      </div>
      <div className={styles.side}>
        {slots.customer}
        {slots.payment}
        {slots.notes}
        {(mayCancel || mayFail) && <section className={`${styles.card} ${styles.danger}`} style={order(8)} aria-labelledby="order-danger">
          <div className={styles.cardHead}><div><h2 id="order-danger">{t.dangerTitle}</h2><p className={styles.sub}>{t.dangerBody}</p></div></div>
          <div className={styles.dangerList}>
            {mayFail && <div><Button variant="danger" icon="deliveryFailed" full disabled={busy} onClick={() => { setError(null); setFailedOpen(true); }}>{t.markFailed}</Button>
              <p className={styles.sub}>{t.failedHint}</p></div>}
            {mayCancel && <div><Button variant="danger" icon="cancelled" full disabled={busy} onClick={() => { setError(null); setCancelOpen(true); }}>{t.cancel}</Button>
              <p className={styles.sub}>{writtenOff ? delivery.cancelLost : t.cancelHint}</p></div>}
          </div>
        </section>}
      </div>
    </div>

    {cancelPresent && <CancelSheet open={cancelOpen} busy={saving || receipt !== null} error={error}
      explanation={writtenOff ? delivery.cancelLost : delivery.cancelHeld} onClose={() => setCancelOpen(false)}
      onConfirm={reason => confirmed(run(() => cancelOrderAction(current.id, reason), fresh => fresh.stage === "cancelled", "cancel", () => setCancelOpen(false)))} />}
    {failedPresent && <DeliveryFailedSheet open={failedOpen} busy={saving || receipt !== null} error={error} onClose={() => setFailedOpen(false)}
      onConfirm={(reason, returned) => confirmed(run(() => failDeliveryAction(current.id, returned, reason), fresh => fresh.stage === "delivery_failed", "failed", () => setFailedOpen(false)))} />}
    {payPresent && <PaymentSheet open={payOpen} busy={saving || receipt !== null} error={error} order={current} onClose={() => setPayOpen(false)}
      onConfirm={(method, reference) => void run(() => completeOrderAction(current.id, method, reference), fresh => fresh.stage === "completed", "payment", () => setPayOpen(false))} />}
    {/* Unmounted after it closes, so every amendment starts from what the order says now. */}
    {mayAmend && amendPresent && <AmendSheet open={amendOpen} order={current} catalogue={catalogue} pending={saving || receipt !== null} error={error}
      onClose={() => setAmendOpen(false)}
      onConfirm={(lines, reason) => void run(() => amendOrderAction(current.id, lines, reason), fresh => fresh.lines.length === lines.length && lines.every(line =>
        fresh.lines.some(item => item.sku === line.sku && item.quantity === line.quantity)), "amend", () => setAmendOpen(false))} />}
  </div>;
}
