"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import Link from "@/components/ui/LoadingLink";
import { cartQuantityLimit } from "@/lib/cart-lines";
import type { ProductFamily } from "@/lib/catalogue/families";
import { BADGE_LABELS } from "@/lib/catalogue/labels";
import type { Product } from "@/lib/catalogue/types";
import { fill, getDictionary, localePath, type Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { CardStepper, useCardCart } from "./AddToCartControl";
import { cardImageSizes, cardName, cardNote, packFrame, selectedSize, type CardDensity } from "./family-card";
import { Price } from "./Price";
import styles from "./FamilyCard.module.css";

export interface FamilyCardProps {
  family: ProductFamily;
  brandName: string;
  locale?: Locale;
  density: CardDensity;
  bestSellerTag?: boolean;
  initialSku?: string;
  priority?: boolean;
  /** Lets a results grid remember the shown SKU for sorting and paging. */
  onSkuChange?: (sku: string) => void;
}

function PackPhoto({ product, density, priority, missing }: {
  product: Product;
  density: CardDensity;
  priority: boolean;
  missing: string;
}) {
  const [failed, setFailed] = useState(false);
  const image = product.image;
  const frame = packFrame(product);
  if (!image || failed) {
    return <span className={styles.missing}><Icon name="image" width={24} height={24} />{missing}</span>;
  }
  return (
    <Image
      src={image.src}
      alt=""
      className={frame ? styles.pack : styles.contained}
      style={frame && { width: frame.width, translate: frame.translate }}
      width={image.width}
      height={image.height}
      quality={85}
      priority={priority}
      sizes={cardImageSizes(density, frame?.scale ?? 1, priority)}
      onError={() => setFailed(true)}
    />
  );
}

export function FamilyCard({
  family, brandName, locale, density, bestSellerTag = false, initialSku, priority = false, onSkuChange,
}: FamilyCardProps) {
  const context = useLocale();
  const language = locale ?? context.locale;
  const t = getDictionary(language);
  const [sku, setSku] = useState(initialSku);
  const product = selectedSize(family, sku);
  const { main, type } = cardName(brandName, product);
  const name = [main, type, product.packSize].filter(Boolean).join(" ");
  const cart = useCardCart(product, name, t.product.quantityStatus);
  const { quantity, hydrated, feedback, atLimit, addOne } = cart;
  const compact = density === "compact";
  const note = cardNote(product, quantity, t);
  const tag = compact && note.kind === "low" ? fill(t.product.leftShort, { count: product.stockQty }) : note.text;
  const noteId = useId();
  const href = localePath(language, `/product/${product.slug}`);
  const badge = bestSellerTag && family.bestSeller && !note.text;

  return (
    <article className={styles.card} data-density={density} data-family={family.id} data-sku={product.sku}>
      <Link href={href} prefetch={false} className={styles.photo} tabIndex={-1} aria-hidden="true">
        <span className={styles.frame}>
          <PackPhoto key={product.image?.src ?? product.sku} product={product} priority={priority}
            density={density} missing={t.product.noPhoto} />
        </span>
      </Link>
      <span className={styles.tag} data-note={note.kind} id={noteId}>
        {badge ? BADGE_LABELS[language].bestSeller : tag}
      </span>
      <div className={styles.body}>
        <Link href={href} prefetch={false} className={styles.name} aria-label={name} title={compact ? name : undefined}>
          <strong>{main}</strong>
          <span>{compact ? product.packSize : type}</span>
        </Link>
        {!compact && (
          <div className={styles.sizes} role="group" data-count={family.sizes.length} aria-label={`${t.product.chooseSize} · ${main}`}>
            {family.sizes.map(size => {
              const out = cartQuantityLimit(size) === 0;
              const label = out ? `${size.packSize} · ${t.product.soldOut}` : size.packSize;
              const chip = <span className={styles.chip} data-out={out || undefined}>{size.packSize}</span>;
              if (family.sizes.length === 1) return <span key={size.sku}>{chip}</span>;
              // Before hydration every size is a usable deep link.
              if (!hydrated) {
                return <a key={size.sku} aria-label={label} aria-current={size.sku === product.sku}
                  href={localePath(language, `/product/${size.slug}`)}>{chip}</a>;
              }
              return (
                <button type="button" key={size.sku} aria-label={label} aria-pressed={size.sku === product.sku}
                  aria-describedby={size.sku === product.sku && note.text ? noteId : undefined}
                  onClick={() => {
                    setSku(size.sku);
                    onSkuChange?.(size.sku);
                  }}>
                  {chip}
                </button>
              );
            })}
          </div>
        )}
        <div className={styles.buy}>
          <span aria-live="polite" aria-atomic="true">
            <span key={product.sku} className={styles.swap}>
              <Price amount={product.price} />
            </span>
          </span>
          {compact ? (
            <CardStepper className={styles.stepper} product={product} t={t} name={name} cart={cart} noteId={noteId} />
          ) : (
            <button type="button" className={styles.add} aria-label={fill(t.product.addAria, { name })}
              disabled={!hydrated || atLimit} aria-busy={!hydrated} aria-describedby={noteId} onClick={addOne}>
              <Icon name="plus" width={24} height={24} />
            </button>
          )}
          {feedback.status}
        </div>
      </div>
    </article>
  );
}
