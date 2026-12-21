"use client";

import { useState } from "react";
import { AdminIcon } from "../kit/AdminIcon";
import { Button, Sheet } from "@/components/admin/ui";
import { AdminNotice } from "../AdminState";
import { Appear } from "../motion/Appear";
import { Collapse } from "../motion/Collapse";
import { HoldButton } from "../kit/HoldButton";
import { JellyRadio } from "../kit/JellyRadio";
import { useToolbarCopy } from "../toolbar/useAdminList";
import { formatTsh } from "@/lib/admin/format";
import { CANCELLATION_REASONS, DELIVERY_FAILURE_REASONS, orderTotals, type AdminOrder } from "@/lib/admin/model";
import styles from "./OrderDetail.module.css";

/**
 * The reason sheets behind the order page's two destructive actions, and the
 * payment sheet that completes an order. The server actions need a reason, so
 * the press-and-hold sits at the end of each sheet, once a reason is chosen.
 * Stored reasons stay the English record; only what is shown is translated.
 */

type SheetProps = { open: boolean; busy: boolean; error: string | null; onClose: () => void };

export function CancelSheet({ explanation, onConfirm, ...sheet }: SheetProps & {
  explanation: string; onConfirm: (reason: string) => Promise<void>;
}) {
  const t = useToolbarCopy().admin.order;
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const needsNote = reason === "Other";
  const ready = !!reason && (!needsNote || note.trim().length > 0);
  return <Sheet open={sheet.open} onClose={sheet.onClose} busy={sheet.busy} title={t.cancelTitle}>
    <p className={styles.sheetText}>{explanation}</p>
    <div className={styles.sheetStack}>
      <JellyRadio label={t.cancelWhy} value={reason} onChange={setReason} disabled={sheet.busy}
        items={CANCELLATION_REASONS.map((value, index) => ({ value, label: t.cancelReasons[index] ?? value }))} />
      <Collapse open={needsNote}>
        <label className={styles.fieldLabel}>{t.whatHappened}
          <input className={styles.noteInput} value={note} onChange={event => setNote(event.target.value)} placeholder={t.notePlaceholder} />
        </label>
      </Collapse>
    </div>
    <div className={styles.sheetActions}>
      <HoldButton hint={t.holdCancel} instruction={t.holdInstruction} confirmed={t.holdCancelled} failed={t.holdNotSaved}
        disabled={!ready} onConfirm={() => onConfirm(needsNote ? `${reason}: ${note.trim()}` : reason)} />
      <Button variant="secondary" full disabled={sheet.busy} onClick={sheet.onClose}>{t.keep}</Button>
    </div>
    <Appear show={!!sheet.error} className="mt-4"><AdminNotice>{sheet.error}</AdminNotice></Appear>
  </Sheet>;
}

export function DeliveryFailedSheet({ onConfirm, ...sheet }: SheetProps & {
  onConfirm: (reason: string, returned: boolean) => Promise<void>;
}) {
  const dict = useToolbarCopy();
  const t = dict.admin.order;
  const delivery = dict.adminDelivery;
  const [reason, setReason] = useState("");
  // No default: guessing whether the items came back quietly loses or invents stock.
  const [returned, setReturned] = useState("");
  return <Sheet open={sheet.open} onClose={sheet.onClose} busy={sheet.busy} title={t.failedTitle}>
    <div className={styles.sheetStack}>
      <JellyRadio label={t.whatWrong} value={reason} onChange={setReason} disabled={sheet.busy}
        items={DELIVERY_FAILURE_REASONS.map((value, index) => ({ value, label: t.failureReasons[index] ?? value }))} />
      <div>
        <JellyRadio label={t.returnedQuestion} value={returned} onChange={setReturned} disabled={sheet.busy} items={[
          { value: "yes", label: <>{delivery.returned} · {delivery.reserved}</> },
          { value: "no", label: <>{delivery.lost} · {delivery.writeOff}</> },
        ]} />
        <p className={styles.warning}><AdminIcon name="inventory" size={16} /><span>{delivery.choose}</span></p>
      </div>
    </div>
    <div className={styles.sheetActions}>
      <HoldButton hint={t.holdFailed} instruction={t.holdInstruction} confirmed={t.holdMarked} failed={t.holdNotSaved}
        disabled={!reason || !returned} onConfirm={() => onConfirm(reason, returned === "yes")} />
      <Button variant="secondary" full disabled={sheet.busy} onClick={sheet.onClose}>{dict.admin.common.goBack}</Button>
    </div>
    <Appear show={!!sheet.error} className="mt-4"><AdminNotice>{sheet.error}</AdminNotice></Appear>
  </Sheet>;
}

export function PaymentSheet({ order, onConfirm, ...sheet }: SheetProps & {
  order: AdminOrder; onConfirm: (method: "cash" | "digital", reference: string) => void;
}) {
  const admin = useToolbarCopy().admin;
  const t = admin.order;
  const [method, setMethod] = useState("");
  const [reference, setReference] = useState("");
  const digital = method === "digital";
  const ready = !!method && (!digital || reference.trim().length > 0);
  return <Sheet open={sheet.open} onClose={sheet.onClose} busy={sheet.busy} title={t.payTitle}>
    <div className={styles.amount}><span>{t.amountToCollect}</span><strong>{formatTsh(orderTotals(order).total)}</strong></div>
    <p className={styles.sheetText}>
      {t.chosePrefix} <b>{order.payment.preference === "Cash on delivery" ? t.preferenceCash : t.preferenceDigital}</b>. {t.recordActual}
    </p>
    <div className={styles.sheetStack}>
      <JellyRadio label={t.payment} value={method} onChange={setMethod} disabled={sheet.busy}
        items={[{ value: "cash", label: t.payCash }, { value: "digital", label: t.payDigital }]} />
      <Collapse open={digital}>
        <label className={styles.fieldLabel}>{t.referenceLabel}
          <input className={styles.noteInput} value={reference} onChange={event => setReference(event.target.value)} placeholder={t.referencePlaceholder} />
          <small>{t.referenceHint}</small>
        </label>
      </Collapse>
    </div>
    <div className={styles.sheetActions}>
      <Button variant="accent" full disabled={!ready} state={sheet.busy ? "busy" : sheet.error ? "failed" : "idle"}
        className="order-retry-payment" onClick={() => onConfirm(digital ? "digital" : "cash", reference.trim())}>
        {admin.nextAction.out_for_delivery}
      </Button>
      <Button variant="secondary" full disabled={sheet.busy} onClick={sheet.onClose}>{t.notYet}</Button>
    </div>
    <p className={styles.warning}><AdminIcon name="info" size={16} /><span>{t.completeWarning}</span></p>
    <Appear show={!!sheet.error} className="mt-4"><AdminNotice>{sheet.error}</AdminNotice></Appear>
  </Sheet>;
}
