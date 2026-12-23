"use client";

import GlideSelect from "@/components/ui/GlideSelect";
import { shopViewport } from "@/components/shop/paging/viewport";
import Image from "next/image";
import { useId, useState, type Ref } from "react";
import { Icon } from "@/components/ui/Icon";
import Link from "@/components/ui/LoadingLink";
import { useCartControls } from "@/lib/cart";
import { cartQuantityLimit } from "@/lib/cart-lines";
import type { ProductFamily } from "@/lib/catalogue/families";
import { BADGE_LABELS } from "@/lib/catalogue/labels";
import type { Product } from "@/lib/catalogue/types";
import { fill, localePath, type Locale } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/client";
import { CardStepper } from "./AddToCartControl";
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
  /** Shop defers distant images and size pickers. Keep the real Add mounted for queued taps. */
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
  const { locale: language, t } = useLocale(locale);
  const [sku, setSku] = useState(initialSku);
  const product = selectedSize(family, sku);
  const { main, type } = cardName(brandName, product);
  const name = [main, type, product.packSize].filter(Boolean).join(" ");
  // This card already has its sizes. Other saved cart lines may still be loading.
  const { hydrated: cartReady } = useCartControls(product);
  const hydrated = cartReady && !standby;
  const compact = density === "compact";
  // Narrow letters take less room. Only long essential types need to share the brand line.
  const flow = compact && main === brandName && type.replace(/[il]/gi, "").length >= 16
    ? type.length >= 20 ? "long" : "narrow" : undefined;
  const note = cardNote(product, t);
  const tag = compact && note.kind === "low" ? fill(t.product.leftShort, { count: product.stockQty }) : note.text;
  const noteId = useId();
  const href = localePath(language, `/product/${product.slug}`);
  const badge = bestSellerTag && family.bestSeller && !note.text;

  const photo = <PackPhoto key={product.image?.src ?? product.sku} product={product} priority={priority}
    density={density} missing={t.product.noPhoto} />;

  const options = family.sizes.map(size => ({
    value: size.sku,
    label: size.packSize,
    tag: cartQuantityLimit(size) ? undefined : t.product.soldOut,
  }));
  const choose = (next: string) => {
    setSku(next);
    onSkuChange?.(next);
  };
  const chooseLabel = `${t.product.chooseSize} · ${main}`;
  const paired = options.length === 2 && options.every(o => o.label.length <= 5);
  const widePrice = family.sizes.some(p => p.price >= 100000);
  return (
    <article ref={standby} className={styles.card} data-density={density} data-family={family.id} data-sku={product.sku}>
      <Link href={href} prefetch={false} className={styles.photo} tabIndex={-1} aria-hidden="true">
        <span className={styles.tag} data-note={note.kind} id={noteId}>
          {badge ? BADGE_LABELS[language].bestSeller : tag}
        </span>
        <span className={styles.frame}>
          {standby ? <noscript>{photo}</noscript> : photo}
        </span>
      </Link>
      <div className={styles.body}>
        <Link href={href} prefetch={false} className={styles.name} aria-label={name} data-flow={flow}
          aria-describedby={tag ? noteId : undefined} title={compact ? name : undefined}>
          <strong data-long={main.length >= 23 || undefined}>{main}</strong>
          <span data-essential={main === brandName || undefined}>{type}</span>
        </Link>
        <div className={styles.details} data-pair={paired || undefined} data-wide={widePrice || undefined}>
          {options.length === 1 ? <span className={styles.single}>{product.packSize}</span> : (
            <>
              {(paired || !hydrated) && (
                <div className={styles.sizes} role="group" data-count={options.length} aria-label={chooseLabel}>
                  {options.map(({ value, label, tag: unavailable }, index) => {
                    const title = unavailable ? `${label} · ${unavailable}` : label;
                    const chip = <span className={styles.chip} data-out={unavailable ? "" : undefined}>{label}</span>;
                    return hydrated ? (
                      <button type="button" key={value} aria-label={title} aria-pressed={value === product.sku}
                        onClick={() => choose(value)}>{chip}</button>
                    ) : (
                      <a key={value} aria-label={title} aria-current={value === product.sku}
                        href={localePath(language, `/product/${family.sizes[index].slug}`)}>{chip}</a>
                    );
                  })}
                </div>
              )}
              {hydrated && <GlideSelect className={styles.picker} size="shop" animateOptions menuBounds={shopViewport}
                menuWidth={186} options={options} value={product.sku} onChange={choose}
                ariaLabel={`${chooseLabel} · ${product.packSize}`} aria-describedby={tag ? noteId : undefined} />}
            </>
          )}
          <span aria-live="polite" aria-atomic="true" className={styles.amount}>
            <span key={product.sku} className={styles.swap}><Price amount={product.price} /></span>
          </span>
        </div>
        <CardStepper className={styles.stepper} product={product} t={t} name={name}
          noteId={note.text ? noteId : undefined} />
      </div>
    </article>
  );
}
