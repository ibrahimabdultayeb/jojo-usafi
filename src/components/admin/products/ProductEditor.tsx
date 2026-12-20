"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ADMIN_DURATION_MS, ADMIN_EASE, seconds } from "../motion/tokens";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, SaveState, inputClass } from "@/components/admin/ui";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { can, type Role } from "@/lib/admin/permissions";
import {
  addStockAction,
  countStockAction,
  saveProductAction,
  type ActionResult,
  type ProductPatch,
} from "@/lib/admin/actions";
import { fill, getDictionary, localePath, type Locale } from "@/lib/i18n";
import { parseStockInput } from "@/lib/domain/inventory";
import { parseMoneyInput } from "@/lib/domain/money";
import type { AdminProduct } from "@/lib/admin/model";
import { EditorCard, EditorField, EditorSwitch, Fold } from "./EditorParts";
import { Collapse } from "../motion/Collapse";
import { Appear } from "../motion/Appear";
import { useAdminToast } from "../motion/Toast";
import { receiptAttempt } from "./receiptAttempt";
import styles from "./productEditor.module.css";

/**
 * The product editor.
 *
 * Layout, top to bottom:
 *   1. a header that says which product this is and what state it is in;
 *   2. four cards — PHOTO, PRICE, STOCK, WEBSITE VISIBILITY — holding everything
 *      an operator changes weekly (the photo card is passed in as `photo`);
 *   3. "More details", folded sections for the rarely-used and read-only things.
 *
 * Stock is changed by *receiving* or *counting*, never by typing over a number.
 * Both go through the ledger-backed database functions, so every movement
 * carries who, when, how many and why — `on_hand` is never overwritten here.
 *
 * The SKU is read-only because past orders point at it. There is no delete
 * button; a product that is gone is archived. The role only decides which
 * controls are drawn; every write is authorised again on the server.
 */

export function ProductEditor({ product, role, receive, photo, costSection, locale = "en" }: {
  product: AdminProduct; role: Role; receive?: boolean; photo?: ReactNode; costSection?: ReactNode; locale?: Locale;
}) {
  const reduced = useReducedMotion();
  const t = getDictionary(locale).adminProduct;
  const router = useRouter();
  const inFlight = useRef(false);
  const version = useRef(product.updatedAt);
  const [pending, startTransition] = useTransition();
  const [workingKey, setWorkingKey] = useState("save");

  const editPricing = can(role, "products.editPricing");
  const editStock = can(role, "products.editStock");
  const editVisibility = can(role, "products.editVisibility");

  const [price, setPrice] = useState(String(product.price));
  const [offerPrice, setOfferPrice] = useState(product.offerPrice ? String(product.offerPrice) : "");
  const [visible, setVisible] = useState(product.visible);
  const [featured, setFeatured] = useState(product.featured);
  const [bestSeller, setBestSeller] = useState(product.bestSeller);
  const [lifecycle, setLifecycle] = useState(product.lifecycle);

  const [save, setSave] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const { toast } = useAdminToast();
  const dismiss = useRef<(() => void) | null>(null);
  const retry = useRef(saveEveryday);
  const failedField = useRef<HTMLInputElement | null>(null);
  const amount = useRef<HTMLInputElement>(null);
  const dirty = price !== String(product.price) ||
    offerPrice !== (product.offerPrice ? String(product.offerPrice) : "");
  const edited = locale === "sw" ? "Haijahifadhiwa" : "Unsaved";
  const savedLabel = locale === "sw" ? "Bidhaa Imehifadhiwa" : "Product Saved";
  useLayoutEffect(() => { retry.current = saveEveryday; });
  useEffect(() => () => dismiss.current?.(), []);
  useEffect(() => {
    if (save !== "saved") return;
    const timer = setTimeout(() => setSave("idle"), 3000);
    return () => clearTimeout(timer);
  }, [save]);

  function setProblem(message: string | null, again?: () => void) {
    dismiss.current?.();
    dismiss.current = message ? toast({ message, error: true, retry: again }) : null;
  }

  useEffect(() => {
    if (!pending && save === "failed" && workingKey === "save" && document.activeElement === document.body) {
      failedField.current?.focus({ preventScroll: true });
    }
  }, [pending, save, workingKey]);

  const [stockOpen, setStockOpen] = useState(editStock && !!receive);
  useEffect(() => { if (stockOpen) amount.current?.focus({ preventScroll: true }); }, [stockOpen]);
  const [receipt, setReceipt] = useState(() =>
    editStock && receive && typeof window !== "undefined" ? receiptAttempt(null, "open") : null
  );
  const uncertain = !!receipt?.uncertain;
  const [stockAmount, setStockAmount] = useState("");
  const [stockMode, setStockMode] = useState<"add" | "count">("add");
  const [stockNote, setStockNote] = useState("");
  const [countReason, setCountReason] = useState("");

  const offerInvalid = offerPrice !== "" && Number(offerPrice) >= Number(price);

  /** Why a counted number differs from the system's. The database insists on one. */
  const countReasons = [t.reasonStockTake, t.reasonDamaged, t.reasonExtra, t.reasonMistake];

  /**
   * One shape for every write: ask the server, show what it said, and refresh
   * so the numbers on screen come back from the database rather than from the
   * guess this component just made.
   */
  function run(operation: () => Promise<ActionResult>, onDone?: () => void, key = "stock", again?: () => void) {
    if (inFlight.current) return;
    const trigger = key === "save" ? failedField.current : document.activeElement;
    const repeat = again && (() => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
      again();
    });
    inFlight.current = true;
    setWorkingKey(key);
    setSave("saving");
    setProblem(null);
    startTransition(async () => {
      let result: ActionResult;
      try { result = await operation(); } catch {
        result = { ok: false, message: t.saveFailed, uncertain: true };
      }
      inFlight.current = false;
      if (result.ok) {
        if (result.updatedAt) version.current = result.updatedAt;
        setSave("saved");
        onDone?.();
        router.refresh();
        toast({ message: savedLabel });
      } else {
        setSave("failed");
        if (key === "stock" && stockMode === "add" && result.uncertain) {
          setReceipt(receiptAttempt(receipt, "uncertain"));
        } else {
          setProblem(result.message, repeat);
        }
      }
    });
  }

  /**
   * Price, offer, visibility and badges are saved as one patch. The alternative
   * — a save per field — could leave a price written and a visibility toggle
   * not, which is exactly the half-applied state the operator cannot see.
   */
  function saveEveryday(overrides: Partial<ProductPatch> = {}) {
    if (inFlight.current) return;
    if (offerInvalid) {
      setSave("failed");
      setProblem(t.offerInvalid);
      return;
    }
    const parsedPrice = parseMoneyInput(price);
    const parsedOffer = offerPrice.trim() === "" ? { ok: true as const, value: null } : parseMoneyInput(offerPrice);
    if (!parsedPrice.ok || !parsedOffer.ok) {
      setSave("failed");
      setProblem(!parsedPrice.ok ? parsedPrice.reason : !parsedOffer.ok ? parsedOffer.reason : t.checkPrice);
      return;
    }
    if (parsedOffer.value !== null && parsedOffer.value >= parsedPrice.value) {
      setSave("failed"); setProblem(t.offerInvalid); return;
    }
    const patch: ProductPatch = {
      priceTzs: parsedPrice.value,
      offerPriceTzs: parsedOffer.value,
      storefrontVisible: visible,
      featured,
      bestSeller,
      lifecycle: lifecycle as ProductPatch["lifecycle"],
      ...overrides,
    };
    run(() => saveProductAction(product.id, patch, version.current), () => {
      setVisible(patch.storefrontVisible); setFeatured(patch.featured);
      setBestSeller(patch.bestSeller); setLifecycle(patch.lifecycle);
      setPrice(String(patch.priceTzs)); setOfferPrice(patch.offerPriceTzs === null ? "" : String(patch.offerPriceTzs));
    }, Object.keys(overrides)[0] ?? "save", () => retry.current(overrides));
  }

  function applyStock() {
    const parsed = parseStockInput(stockAmount, stockMode);
    if (!parsed.ok) { setProblem(parsed.reason); setSave("failed"); return; }
    if (stockMode === "count" && !countReason) { setProblem(t.chooseReason); return; }
    const n = parsed.value;

    if (stockMode === "add") {
      if (!receipt) return;
      run(() => addStockAction(product.id, n, stockNote.trim() || t.receivedDefault, receipt.key), resetStock);
    } else {
      const reason = [countReason, stockNote.trim()].filter(Boolean).join(" — ");
      run(() => countStockAction(product.id, n, reason), resetStock);
    }
  }

  function resetStock() {
    if (stockMode === "add") setReceipt(receiptAttempt(receipt, "reset"));
    setStockAmount("");
    setStockNote("");
    setCountReason("");
    setStockOpen(false);
  }

  const stockEntry = parseStockInput(stockAmount, stockMode);
  const canApplyStock = stockEntry.ok && !pending && (stockMode === "add" || countReason !== "");

  function feedback(key: string) {
    if (workingKey !== key) return "idle";
    return save === "saved" ? "done" : save === "failed" ? "failed" : "idle";
  }

  const live = product.visible && product.lifecycle === "active" && !product.missingImage;
  const outOfStock = product.available <= 0;
  const lowStock = !outOfStock && product.available <= product.lowStockThreshold;
  const statusLabel = product.lifecycle === "active" ? t.statusActive : product.lifecycle === "archived" ? t.statusArchived : product.lifecycle;
  const notSet = t.notSet;

  return (
    <div className={styles.page} lang={locale}>
      {/* 1 — Header: which product, and what state it is in */}
      <header className={styles.header}>
        <div className={styles.identity}>
          <h2 className={styles.name}>{product.name}</h2>
          <p className={styles.meta}>
            <b>{t.sku} {product.sku}</b> · {product.brandName} · {product.packSize}
          </p>
          <ul className={styles.chips} aria-label={t.statusActive}>
            <li className={`${styles.chip} ${product.lifecycle === "active" ? styles.chipGood : styles.chipWarn}`}>{statusLabel}</li>
            <li className={`${styles.chip} ${product.visible ? styles.chipGood : ""}`}>{product.visible ? t.shown : t.hidden}</li>
            {product.missingImage && <li className={`${styles.chip} ${styles.chipWarn}`}>{t.noPhoto}</li>}
            {outOfStock && <li className={`${styles.chip} ${styles.chipBad}`}>{t.outOfStock}</li>}
            {lowStock && <li className={`${styles.chip} ${styles.chipWarn}`}>{t.lowStock}</li>}
            {product.suspiciousPrice && <li className={`${styles.chip} ${styles.chipBad}`}>{t.priceUnconfirmed}</li>}
          </ul>
        </div>
        <div className={styles.headerSide}>
          {live ? (
            <Link className={styles.viewLink} href={localePath(locale, `/product/${product.slug}`)} target="_blank" rel="noopener noreferrer">
              <AdminIcon name="arrowUpRight" size={16} />{t.viewOnWebsite}
            </Link>
          ) : (
            <span className={styles.muted}>{t.notLive}</span>
          )}
          <SaveState state={save} />
        </div>
      </header>

      {/* 2 — The four primary cards */}
      {/* The missing-photo chip can wrap onto its own line on phones. */}
      <motion.div className={styles.grid} layout={reduced ? false : "position"}
        layoutDependency={product.missingImage}
        transition={{ layout: { duration: seconds(ADMIN_DURATION_MS.base), ease: ADMIN_EASE.out } }}>
        {photo}

        <EditorCard id="price" title={t.priceTitle}>
          <div className={styles.fields}>
            <Appear show={dirty && !pending && save !== "saved"} className={styles.dirty} from="none">
              <span role="status">{edited}</span>
            </Appear>
            <EditorField label={t.sellingPrice} hint={t.sellingHint}>
              <div className={styles.money}>
                <span className={styles.moneyPrefix}>{t.moneyPrefix}</span>
                <input
                  value={price}
                  onChange={(e) => { setProblem(null); setSave("idle"); setPrice(e.target.value); }}
                  onBlur={event => {
                    failedField.current = event.currentTarget;
                    if (price !== String(product.price)) saveEveryday();
                  }}
                  disabled={!editPricing || pending}
                  inputMode="numeric"
                  className={`${inputClass} ${styles.moneyInput}`}
                />
              </div>
            </EditorField>
            <EditorField label={t.offerPrice} hint={t.offerHint} error={offerInvalid ? t.offerInvalid : undefined}>
              <div className={styles.money}>
                <span className={styles.moneyPrefix}>{t.moneyPrefix}</span>
                <input
                  value={offerPrice}
                  onChange={(e) => { setProblem(null); setSave("idle"); setOfferPrice(e.target.value); }}
                  onBlur={event => {
                    failedField.current = event.currentTarget;
                    if (offerPrice !== (product.offerPrice ? String(product.offerPrice) : "")) saveEveryday();
                  }}
                  disabled={!editPricing || pending}
                  inputMode="numeric"
                  placeholder="—"
                  aria-invalid={offerInvalid}
                  className={`${inputClass} ${styles.moneyInput} ${offerInvalid ? styles.invalid : ""}`}
                />
              </div>
            </EditorField>
          </div>
          {editPricing && costSection}
        </EditorCard>

        <EditorCard id="receive-stock" title={t.stockTitle} sub={fill(t.lowAt, { count: product.lowStockThreshold })}>
          <div className={styles.figures}>
            <div className={`${styles.figure} ${styles.figureMain}`}>
              <span className={styles.figureLabel}>{t.available}</span>
              <span className={styles.figureValue}>{product.available}</span>
            </div>
            <div className={styles.figure}>
              <span className={styles.figureLabel}>{t.onHand}</span>
              <span className={styles.figureValue}>{product.stock}</span>
            </div>
            <div className={styles.figure}>
              <span className={styles.figureLabel}>{t.reserved}</span>
              <span className={styles.figureValue}>{product.reserved}</span>
            </div>
          </div>

          {editStock && (
            <div className={styles.actions}>
              <Button variant="secondary" icon="plus" disabled={pending || uncertain} onClick={() => {
                setReceipt(receiptAttempt(receipt, "open"));
                setStockMode("add");
                setStockOpen(true);
              }}>
                {t.receiveStock}
              </Button>
              <Button variant="secondary" icon="check" disabled={pending || uncertain} onClick={() => { setStockMode("count"); setStockOpen(true); }}>
                {t.countStock}
              </Button>
            </div>
          )}

          <Collapse open={stockOpen} className={styles.stockCollapse}>
            <div className={styles.panel}>
              <EditorField
                label={stockMode === "add" ? t.receiveAmount : t.countAmount}
                error={stockAmount !== "" && !stockEntry.ok ? stockEntry.reason : undefined}
                hint={stockMode === "add" ? t.receiveAmountHint : t.countAmountHint}
              >
                <input
                  ref={amount}
                  disabled={pending || uncertain}
                  aria-invalid={stockAmount !== "" && !stockEntry.ok}
                  value={stockAmount}
                  onChange={(e) => setStockAmount(e.target.value)}
                  inputMode="numeric"
                  className={`${inputClass} tabular-nums`}
                />
              </EditorField>

              {/* A count has to say why it differs; tap, don't type. */}
              <Collapse open={stockMode === "count"} className={styles.stockCollapse}>
                <div className={styles.field}>
                  <p className={styles.label}>{t.countWhy}</p>
                  <div className={styles.reasons}>
                    {countReasons.map((option) => (
                      <button
                        key={option}
                        type="button"
                        disabled={pending}
                        onClick={() => setCountReason(option)}
                        aria-pressed={countReason === option}
                        className={`${styles.reason} ${countReason === option ? styles.reasonOn : ""}`}
                      >
                        {option}
                        {countReason === option && <AdminIcon name="check" size={16} />}
                      </button>
                    ))}
                  </div>
                </div>
              </Collapse>

              <EditorField label={stockMode === "add" ? t.receiveNote : t.countNote} hint={t.noteHint}>
                <input
                  disabled={pending || uncertain}
                  value={stockNote}
                  onChange={(e) => setStockNote(e.target.value)}
                  className={inputClass}
                  placeholder={stockMode === "add" ? t.receivePlaceholder : t.countPlaceholder}
                />
              </EditorField>

              {uncertain && (
                <p role="alert" className={styles.notice}>
                  <AdminIcon name="error" size={16} /> {t.receiptUncertain}
                </p>
              )}
              <div className={styles.pair}>
                <Button variant="secondary" disabled={pending} full
                  onClick={stockMode === "add" ? resetStock : () => setStockOpen(false)}>
                  {t.cancel}
                </Button>
                <Button state={feedback("stock")} busy={pending && workingKey === "stock"} variant="accent" onClick={applyStock} disabled={!canApplyStock} full>
                  {uncertain ? t.retryReceipt : stockMode === "add" ? t.addToStock : t.saveCount}
                </Button>
              </div>
            </div>
          </Collapse>
        </EditorCard>

        <EditorCard id="visibility" title={t.visibilityTitle}>
          <div className={styles.switches}>
            <EditorSwitch
              label={t.showOnWebsite}
              busy={pending && workingKey === "storefrontVisible"}
              hint={visible ? t.showOnHint : t.showOffHint}
              checked={save === "saving" && workingKey === "storefrontVisible" ? !visible : visible}
              disabled={!editVisibility || pending}
              onChange={(v) => saveEveryday({ storefrontVisible: v })}
            />
            <EditorSwitch
              label={t.featured}
              busy={pending && workingKey === "featured"}
              hint={t.featuredHint}
              checked={save === "saving" && workingKey === "featured" ? !featured : featured}
              disabled={!editVisibility || pending}
              onChange={(v) => saveEveryday({ featured: v })}
            />
            <EditorSwitch
              label={t.bestSeller}
              busy={pending && workingKey === "bestSeller"}
              hint={t.bestSellerHint}
              checked={save === "saving" && workingKey === "bestSeller" ? !bestSeller : bestSeller}
              disabled={!editVisibility || pending}
              onChange={(v) => saveEveryday({ bestSeller: v })}
            />
          </div>
          <p className={styles.hint}>{t.saveStatus}</p>
        </EditorCard>
      </motion.div>

      {/* 3 — Less-used details, folded but one click away */}
      <section className={styles.more} aria-labelledby="more-details-title">
        <div className={styles.moreHead}>
          <h2 id="more-details-title" className={styles.cardTitle}>{t.moreTitle}</h2>
          <p className={styles.cardSub}>{t.moreIntro}</p>
        </div>

        <Fold title={t.descriptionTitle}>
          <EditorField label={t.descriptionTitle} hint={t.descriptionHint}>
            <textarea className={styles.textarea} defaultValue={product.description} rows={4} placeholder={t.descriptionNone} readOnly />
          </EditorField>
        </Fold>

        <Fold title={t.detailsTitle}>
          <p className={styles.hint}>{t.detailsHint}</p>
          <div className={styles.twoCol}>
            <EditorField label={t.name}><input defaultValue={product.name} className={inputClass} readOnly /></EditorField>
            <EditorField label={t.category}><input defaultValue={product.categoryName} className={inputClass} readOnly /></EditorField>
            <EditorField label={t.brand}><input defaultValue={product.brandName ?? ""} className={inputClass} readOnly /></EditorField>
            <EditorField label={t.size}><input defaultValue={product.packSize} className={inputClass} readOnly /></EditorField>
            <EditorField label={t.lowThreshold}><input defaultValue={String(product.lowStockThreshold)} className={`${inputClass} tabular-nums`} readOnly /></EditorField>
          </div>
        </Fold>

        <Fold title={t.identifiersTitle}>
          <p className={styles.hint}>{t.identifiersHint}</p>
          <div className={styles.twoCol}>
            <EditorField label={t.sku}><input defaultValue={product.sku} className={inputClass} readOnly disabled /></EditorField>
            <EditorField label={t.webAddress}><input defaultValue={`/product/${product.slug}`} className={inputClass} readOnly /></EditorField>
            <EditorField label={t.barcode}><input defaultValue={product.ean ?? notSet} className={inputClass} readOnly /></EditorField>
            <EditorField label={t.carton}><input defaultValue={product.itf14 ?? notSet} className={inputClass} readOnly /></EditorField>
          </div>
        </Fold>

        <Fold title={t.syncTitle}>
          <p className={styles.hint}>{t.syncText}</p>
          <Link className={styles.textLink} href="/admin/more/catalogue-sync">{t.syncLink}</Link>
        </Fold>

        <Fold title={t.historyTitle}>
          <p className={styles.hint}>{t.historyText}</p>
          <Link className={styles.textLink} href="/admin/more/activity">{t.historyLink}</Link>
        </Fold>

        {/* No delete: products are archived, never destroyed. */}
        <Fold title={t.retireTitle}>
          <p className={styles.hint}>{t.retireText}</p>
          <div className={styles.actions}>
            {lifecycle === "archived" ? (
              <Button variant="secondary" icon="unarchive" state={feedback("lifecycle")} busy={pending && workingKey === "lifecycle"} disabled={!editVisibility || pending}
                onClick={() => saveEveryday({ lifecycle: "active" })}>
                {t.unarchive}
              </Button>
            ) : (
              <Button variant="secondary" icon="archive" state={feedback("lifecycle")} busy={pending && workingKey === "lifecycle"} disabled={!editVisibility || pending}
                // Archiving also takes it off the shop: an archived product that
                // is still buyable is a contradiction the customer would find.
                onClick={() => saveEveryday({ lifecycle: "archived", storefrontVisible: false })}>
                {t.archive}
              </Button>
            )}
          </div>
        </Fold>
      </section>
    </div>
  );
}
