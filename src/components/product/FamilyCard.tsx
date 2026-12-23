"use client";

import Image from "next/image";
import { useId, useState, type Ref } from "react";
import { Icon } from "@/components/ui/Icon";
import Link from "@/components/ui/LoadingLink";
import { useCart } from "@/lib/cart";
import { cartQuantityLimit } from "@/lib/cart-lines";
import type { ProductFamily } from "@/lib/catalogue/families";
import { BADGE_LABELS } from "@/lib/catalogue/labels";
import type { Product } from "@/lib/catalogue/types";
import { fill, getDictionary, localePath, type Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { CardStepper } from "./AddToCartControl";
import { cardImageSizes, cardName, cardNote, packFrame, selectedSize, type CardDensity } from "./family-card";
import { Price } from "./Price";
import styles from "./FamilyCard.module.css";
import stepper from "./CardStepper.module.css";

export interface FamilyCardProps {
  family: ProductFamily;
  brandName: string;
  locale?: Locale;
  density: CardDensity;
  bestSellerTag?: boolean;
  initialSku?: string;
  priority?: boolean;
  /** Shop can observe distant rows before mounting the photo and quantity control. */
  standby?: Ref<HTMLElement>;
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
  family, brandName, locale, density, bestSellerTag = false, initialSku, priority = false, onSkuChange, standby,
}: FamilyCardProps) {
  const context = useLocale();
  const language = locale ?? context.locale;
  const t = getDictionary(language);
  const [sku, setSku] = useState(initialSku);
  const product = selectedSize(family, sku);
  const { main, type } = cardName(brandName, product);
  const name = [main, type, product.packSize].filter(Boolean).join(" ");
  // This card already has its sizes. Other saved cart lines may still be loading.
  const { hydrated } = useCart(product);
  const compact = density === "compact";
  const note = cardNote(product, t);
  const tag = compact && note.kind === "low" ? fill(t.product.leftShort, { count: product.stockQty }) : note.text;
  const noteId = useId();
  const href = localePath(language, `/product/${product.slug}`);
  const badge = bestSellerTag && family.bestSeller && !note.text;

  const photo = <PackPhoto key={product.image?.src ?? product.sku} product={product} priority={priority}
    density={density} missing={t.product.noPhoto} />;

  return (
    <article ref={standby} className={styles.card} data-density={density} data-family={family.id} data-sku={product.sku}>
      <Link href={href} prefetch={false} className={styles.photo} tabIndex={-1} aria-hidden="true">
        <span className={styles.frame}>
          {standby ? <noscript>{photo}</noscript> : photo}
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
              // Keep native links until both the cart and the card are ready.
              // Restoring the cart need not replace every offscreen chip.
              if (!hydrated || standby) {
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
          {standby ? <span aria-hidden="true" className={`${stepper.slot} ${styles.stepper}`} />
            : <CardStepper className={styles.stepper} product={product} t={t} name={name}
                noteId={note.text ? noteId : undefined} />}
        </div>
      </div>
    </article>
  );
}
