"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Collapse } from "../motion/Collapse";
import { MAX_BYTES } from "@/lib/admin/media";
import { useAdminToast } from "../motion/Toast";
import { ADMIN_DURATION_MS, ADMIN_EASE, seconds } from "../motion/tokens";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/admin/ui";
import { AdminIcon } from "@/components/admin/kit/AdminIcon";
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
  const { toast } = useAdminToast();
  const reduced = useReducedMotion();
  const [preview, setPreview] = useState<string>();
  const previousImage = useRef(image?.src);
  const remove = useRef<HTMLButtonElement>(null);
  const upload = useRef<HTMLButtonElement>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const router = useRouter();
  const chooser = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);
  const [pending, startTransition] = useTransition();
  const [workingKey, setWorkingKey] = useState("upload");
  const [result, setResult] = useState<MediaResult | null>(null);

  useEffect(() => {
    // A closing inert panel can still contain focus until the browser's next paint.
    const active = document.activeElement;
    if (result?.ok && !pending && workingKey === "remove" &&
        (active === document.body || active === remove.current)) {
      upload.current?.focus({ preventScroll: true });
    }
  }, [pending, result, workingKey]);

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
      toast({ message: outcome.message, error: !outcome.ok });
      if (!outcome.ok || key === "remove") setPreview(undefined);
      if (outcome.ok) router.refresh();
    });
  }

  function chosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Clearing the input matters: choosing the same file twice in a row after a
    // refusal would otherwise fire no change event at all.
    event.target.value = "";
    if (!file) return;
    upload.current?.focus({ preventScroll: true });
    previousImage.current = image?.src;
    if (/^image\/(png|jpeg|webp)$/.test(file.type) && file.size <= MAX_BYTES) {
      setPreview(URL.createObjectURL(file));
    }
    const form = new FormData();
    form.set("file", file);
    run(() => uploadProductImageAction(sku, form));
  }

  const source = image?.src;
  const feedback = result ? result.ok ? "done" : "failed" : "idle";
  return (
    <EditorCard id="photo" title={t.photoTitle}>
      <div className={styles.photoRow}>
        <span className={styles.photoFrame}>
          <AnimatePresence initial={false}>
            <motion.span key={source ?? "empty"} className={styles.photoLayer}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ duration: seconds(reduced ? ADMIN_DURATION_MS.quick : ADMIN_DURATION_MS.base), ease: ADMIN_EASE.out }}
              exit={{ opacity: 0, transition: { duration: seconds(reduced ? ADMIN_DURATION_MS.quick : ADMIN_DURATION_MS.exit) } }}>
              {source ? <Image src={source} alt={name} fill sizes="112px" className="object-contain"
                onLoad={() => { if (source !== previousImage.current) setPreview(undefined); }}
                onError={() => setPreview(undefined)} />
                : <span className={styles.photoEmpty}><AdminIcon name="photo" size={24} /></span>}
            </motion.span>
          </AnimatePresence>
          <AnimatePresence>
            {preview && <motion.span key={preview} className={styles.localPreview} aria-hidden="true"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: seconds(reduced ? ADMIN_DURATION_MS.quick : ADMIN_DURATION_MS.base), ease: ADMIN_EASE.out }}>
              <Image src={preview} alt="" fill unoptimized className="object-contain" />
            </motion.span>}
          </AnimatePresence>
          {pending && workingKey === "upload" && <span className={styles.progress} role="progressbar"
            aria-label={locale === "sw" ? "Inapakia Picha" : "Uploading Photo"} />}
        </span>
        <div className={styles.photoText}>
          <div>
            <Collapse open={!!image}>
              <div className={styles.photoText}>
                <p className={styles.photoState}>{isPublic ? t.photoLive : t.photoNotLive}</p>
                <p className={styles.hint}>{isPublic ? t.photoLiveHint : reason}</p>
              </div>
            </Collapse>
            <Collapse open={!image}>
              <div className={styles.photoText}>
                <p className={`${styles.photoState} ${styles.photoStateWarn}`}>{t.photoMissing}</p>
                <p className={styles.hint}>{t.photoMissingHint}</p>
              </div>
            </Collapse>
          </div>
          <p className={styles.hint}>{t.photoRules}</p>
        </div>
      </div>

      {mayEdit ? (
        <div className={styles.photoActions}>
          <input
            ref={chooser}
            type="file"
            accept="image/webp,image/png,image/jpeg"
            onChange={chosen}
            className="hidden"
            aria-hidden="true"
            tabIndex={-1}
          />
          <Button ref={upload} state={workingKey === "upload" ? feedback : "idle"} busy={pending && workingKey === "upload"}
            variant="accent" icon="plus" disabled={pending} onClick={() => chooser.current?.click()}>
            <span className={styles.photoLabel} key={image ? "replace" : "add"}>{image ? t.photoReplace : t.photoAdd}</span>
          </Button>
          <Collapse open={!!image}>
            <Button ref={remove} state={workingKey === "remove" ? feedback : "idle"} busy={pending && workingKey === "remove"}
              variant="danger" icon="trash" disabled={pending || !image}
              onClick={() => run(() => removeProductImageAction(sku), "remove")}>
              {t.photoRemove}
            </Button>
          </Collapse>
        </div>
      ) : (
        <p className={styles.hint}>{t.photoOwnerOnly}</p>
      )}
    </EditorCard>
  );
}
