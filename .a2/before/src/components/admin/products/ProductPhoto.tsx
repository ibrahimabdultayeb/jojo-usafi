"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/admin/ui";
import { Icon } from "@/components/ui/Icon";
import { can, type Role } from "@/lib/admin/permissions";
import { fill, getDictionary, type Locale } from "@/lib/i18n";
import {
  removeProductImageAction,
  uploadProductImageAction,
  type MediaResult,
} from "@/lib/admin/media-actions";
import { EditorCard } from "./EditorParts";
import styles from "./productEditor.module.css";

/** Why a product with a photo is still not on the website. */
export type PhotoBlock = "price" | "hidden" | "status" | null;

/**
 * The PHOTO card: the current picture, whether it is on the website, and how to
 * change it. 106 of the 201 products are held off the website for want of a
 * photograph, so replacing and removing stay one tap away on this card.
 *
 * The file is chosen with a plain `<input type="file">` behind a big button
 * because the native picker is the part a phone already does well. Nothing is
 * stored until the server has read the bytes and agreed they are a product photo.
 */
export function ProductPhoto({
  sku,
  name,
  image,
  isPublic,
  blocked,
  status,
  role,
  locale = "en",
}: {
  sku: string;
  name: string;
  image: { src: string; width: number; height: number } | null;
  isPublic: boolean;
  blocked: PhotoBlock;
  status: string;
  role: Role;
  locale?: Locale;
}) {
  const t = getDictionary(locale).adminProduct;
  const router = useRouter();
  const chooser = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);
  const [pending, startTransition] = useTransition();
  const [workingKey, setWorkingKey] = useState("upload");
  const [result, setResult] = useState<MediaResult | null>(null);

  const mayEdit = can(role, "products.editVisibility");
  const reason = blocked === "price" ? t.blockedPrice
    : blocked === "hidden" ? t.blockedHidden
      : blocked === "status" ? fill(t.blockedStatus, { status }) : t.photoHeldBack;

  function run(operation: () => Promise<MediaResult>, key = "upload") {
    if (inFlight.current) return;
    inFlight.current = true;
    setWorkingKey(key);
    setResult(null);
    startTransition(async () => {
      let outcome: MediaResult;
      try { outcome = await operation(); } catch { outcome = { ok: false, message: t.saveFailed }; }
      inFlight.current = false;
      setResult(outcome);
      if (outcome.ok) router.refresh();
    });
  }

  function chosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Clearing the input matters: choosing the same file twice in a row after a
    // refusal would otherwise fire no change event at all.
    event.target.value = "";
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    run(() => uploadProductImageAction(sku, form));
  }

  return (
    <EditorCard id="photo" title={t.photoTitle}>
      <div className={styles.photoRow}>
        <span className={styles.photoFrame}>
          {image ? (
            <Image src={image.src} alt={name} fill sizes="112px" className="object-contain" />
          ) : (
            <span className={styles.photoEmpty}><Icon name="package" className="h-7 w-7" /></span>
          )}
        </span>
        <div className={styles.photoText}>
          {image ? (
            <>
              <p className={styles.photoState}>{isPublic ? t.photoLive : t.photoNotLive}</p>
              <p className={styles.hint}>{isPublic ? t.photoLiveHint : reason}</p>
            </>
          ) : (
            <>
              <p className={`${styles.photoState} ${styles.photoStateWarn}`}>{t.photoMissing}</p>
              <p className={styles.hint}>{t.photoMissingHint}</p>
            </>
          )}
          <p className={styles.hint}>{t.photoRules}</p>
        </div>
      </div>

      {result && (
        <p role={result.ok ? "status" : "alert"} className={`${styles.result} ${result.ok ? styles.resultOk : styles.resultBad}`}>
          {result.message}
        </p>
      )}

      {mayEdit ? (
        <div className={styles.actions}>
          <input
            ref={chooser}
            type="file"
            accept="image/webp,image/png,image/jpeg"
            onChange={chosen}
            className="hidden"
            aria-hidden="true"
            tabIndex={-1}
          />
          <Button busy={pending && workingKey === "upload"} variant="accent" icon="plus" disabled={pending} onClick={() => chooser.current?.click()}>
            {image ? t.photoReplace : t.photoAdd}
          </Button>
          {image && (
            <Button busy={pending && workingKey === "remove"} variant="danger" icon="trash" disabled={pending} onClick={() => run(() => removeProductImageAction(sku), "remove")}>
              {t.photoRemove}
            </Button>
          )}
        </div>
      ) : (
        <p className={styles.hint}>{t.photoOwnerOnly}</p>
      )}
    </EditorCard>
  );
}
