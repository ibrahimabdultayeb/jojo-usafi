"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "@/components/ui/LoadingLink";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
import { StatusChip } from "@/components/admin/kit/StatusMark";
import { SquishSwitch } from "@/components/admin/kit/SquishSwitch";
import { formatTsh } from "@/lib/admin/format";
import { fill, type Locale } from "@/lib/i18n";
import { useToolbarCopy } from "@/components/admin/toolbar/useAdminList";
import type { AdminProduct } from "@/lib/admin/model";
import { stockBar, stockLevel, visibilityPatch } from "./productListModel";
import styles from "./ProductsList.module.css";

/**
 * One product in the shared record layout (audit fix 10): photo, name (wraps,
 * never cut), size chip, price, stock with its bar, website state and Open.
 * Category and On hand · Reserved join at the wide tier via a container query.
 * "Open" stretches over the record, so a row is one tab stop plus its switch.
 */
export function ProductRecord({ product, locale, missingCost, canEdit, pending, onToggle }: {
  product: AdminProduct;
  locale: Locale;
  missingCost: boolean;
  canEdit: boolean;
  /** The value being saved, while a save is in flight. */
  pending?: boolean;
  onToggle: (sku: string, next: boolean) => void;
}) {
  const copy = useToolbarCopy();
  const p = copy.admin.products;
  const e = copy.adminProduct;
  const level = stockLevel(product.available, product.lowStockThreshold);
  const bar = stockBar(product.available, product.lowStockThreshold);
  const saving = pending !== undefined;
  const visible = saving ? pending : product.visible;
  const editable = canEdit && visibilityPatch(product, !product.visible) !== null;
  const selling = product.offerPrice ?? product.price;
  const href = `/admin/products/${encodeURIComponent(product.sku)}${locale === "sw" ? "?lang=sw" : ""}`;

  return (
    <div className={styles.record} data-sku={product.sku}>
      <span className={`${styles.photo} admin-product-thumbnail`} data-empty={product.image ? undefined : ""}>
        {product.image
          ? <Image src={product.image.src} alt="" fill sizes="48px"/>
          : <AdminIcon name="photo" />}
      </span>

      <div className={styles.product}>
        <span className={styles.name}>{product.name}</span>
        <span className={styles.sub}>{product.sku} · {product.brandName}</span>
        {(!product.image || missingCost || product.suspiciousPrice) && <span className={styles.tags}>
          {product.suspiciousPrice && <StatusChip tone="warning">{e.priceUnconfirmed}</StatusChip>}
          {!product.image && <StatusChip tone="warning" glyph="idle">{e.noPhoto}</StatusChip>}
          {missingCost && <StatusChip tone="neutral" glyph="idle">{copy.adminCosts.missing}</StatusChip>}
        </span>}
      </div>

      <span className={styles.size}>
        <span className="kit-sr">{e.size}: </span>
        <span className={styles.sizeChip}>{product.packSize}</span>
      </span>

      <span className={styles.category}>
        <span className="kit-sr">{e.category}: </span>{product.categoryName}
      </span>

      <span className={styles.price}>
        <span className="kit-sr">{e.priceTitle}: </span>
        <span className={styles.amount}>{formatTsh(selling)}</span>
        {product.offerPrice !== null && <span className={styles.was}>{fill(p.wasPrice, { price: formatTsh(product.price) })}</span>}
      </span>

      <span className={styles.hold}>
        <span className="kit-sr">{fill(p.holdSpoken, { onHand: product.stock, reserved: product.reserved })}</span>
        <span aria-hidden="true">{product.stock} · {product.reserved}</span>
      </span>

      <div className={styles.stock} data-level={level}>
        <span className={styles.stockTop}>
          <span className="kit-sr">{e.available}: </span>
          <span className={styles.units}>{product.available}</span>
          {level === "out" && <StatusChip tone="danger">{copy.adminToolbar.out}</StatusChip>}
          {level === "low" && <StatusChip tone="warning">{copy.adminToolbar.low}</StatusChip>}
          {level === "ok" && product.reserved > 0 && <span className={styles.note}>{fill(p.reservedCount, { count: product.reserved })}</span>}
        </span>
        <span className={styles.track} aria-hidden="true"
          style={{ "--fill": bar.fill, "--tick": bar.tick ?? 0 } as CSSProperties}>
          <span className={styles.fill}/>
          {bar.tick !== null && <span className={styles.tick}/>}
        </span>
      </div>

      <div className={styles.web}>
        {editable ? (
          <SquishSwitch checked={visible} pending={saving} pendingLabel={p.saving}
            onCheckedChange={next => onToggle(product.sku, next)}
            label={<>
              <span aria-hidden="true">{visible ? p.shown : p.hiddenState}</span>
              <span className="kit-sr">{fill(p.switchNamed, { name: product.name })}</span>
            </>}/>
        ) : (
          <StatusChip tone={visible ? "success" : "neutral"}>
            <span className="kit-sr">{p.colWebsite}: </span>{visible ? p.shown : p.hiddenState}
          </StatusChip>
        )}
        {product.lifecycle === "archived" && <span className={styles.lifecycle}>
          <StatusChip tone="neutral" glyph="idle">{e.statusArchived}</StatusChip>
        </span>}
      </div>

      <Link prefetch={false} href={href} className={styles.open} aria-label={fill(p.openNamed, { name: product.name })}>
        <span className={styles.openText} aria-hidden="true">{p.open}</span>
        <AdminIcon name="chevronRight" size={16} />
      </Link>
    </div>
  );
}
