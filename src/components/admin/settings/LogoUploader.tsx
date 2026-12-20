"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAdminToast } from "../motion/Toast";
import { NoticeSlot, Progress, useG2Copy } from "./motion-parts";
import { Button } from "@/components/admin/ui";
import { LOGO_MAX_BYTES } from "@/lib/admin/logo-limits";
import { removeLogoAction, uploadLogoAction } from "@/lib/admin/logo-actions";

/**
 * The shop logo: see it, add it, replace it, remove it.
 *
 * The checks here (type, 1 MB) are a courtesy that saves a round trip; the
 * server reads the file's own bytes and enforces them again, plus the picture
 * size and shape. PNG and WebP only — an SVG can carry code, and a JPEG cannot
 * be transparent.
 */
export function LogoUploader({
  logoUrl,
  mayEdit,
  onVersion,
}: {
  logoUrl: string | null;
  mayEdit: boolean;
  onVersion: (updatedAt: string) => void;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [current, setCurrent] = useState<string | null>(logoUrl);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const { toast } = useAdminToast();
  const copy = useG2Copy();
  // The Save / Remove button leaves once its work is done; focus and the ✓ land on the chooser.
  const chooser = useRef<HTMLButtonElement>(null);
  const [chooserState, setChooserState] = useState<"idle" | "done">("idle");
  const refocus = useRef(false);
  useEffect(() => {
    if (pending || !refocus.current) return;
    refocus.current = false;
    chooser.current?.focus({ preventScroll: true });
  }, [pending]);

  useEffect(() => {
    if (!file) { setPreview(null); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function succeed(message: string) {
    toast({ message });
    setChooserState("done");
    refocus.current = true;
  }

  function choose(next: File | null) {
    setChooserState("idle");
    setProblem(null);
    if (!next) { setFile(null); return; }
    if (next.type !== "image/png" && next.type !== "image/webp") {
      setFile(null);
      setProblem("Choose a PNG or WebP picture. SVG and JPEG logos are not accepted.");
      return;
    }
    if (next.size > LOGO_MAX_BYTES) {
      setFile(null);
      setProblem(`That file is ${(next.size / 1024 / 1024).toFixed(1)}MB. A logo may be at most 1MB.`);
      return;
    }
    setFile(next);
  }

  function upload() {
    if (!file) return;
    const form = new FormData();
    form.set("file", file);
    startTransition(async () => {
      let result;
      try { result = await uploadLogoAction(form); } catch {
        setProblem("Could not upload the logo. Check your connection and try again.");
        return;
      }
      if (!result.ok) { setProblem(result.message); return; }
      setCurrent(result.logoUrl ?? null);
      setFile(null);
      if (input.current) input.current.value = "";
      if (result.updatedAt) onVersion(result.updatedAt);
      succeed(result.message);
      router.refresh();
    });
  }

  function remove() {
    setChooserState("idle");
    startTransition(async () => {
      let result;
      try { result = await removeLogoAction(); } catch {
        setProblem("Could not remove the logo. Check your connection and try again.");
        return;
      }
      if (!result.ok) { setProblem(result.message); return; }
      setCurrent(null);
      if (result.updatedAt) onVersion(result.updatedAt);
      succeed(result.message);
      router.refresh();
    });
  }

  const shown = preview ?? current;
  // Cross-fade: the picture being replaced stays on top just long enough to fade out.
  const [trail, setTrail] = useState<{ from: string | null; to: string | null }>({ from: null, to: shown });
  if (trail.to !== shown) setTrail({ from: trail.to, to: shown });

  return (
    <div className="rounded-xl bg-slate-50 p-3" data-logo-uploader>
      <p className="text-xs font-bold text-slate-700">Logo</p>
      <p className="mt-0.5 text-xs font-medium text-slate-500">
        {current
          ? "This logo shows in the website header and footer."
          : "Not set yet — the website shows the JOJO USAFI wordmark instead. Add your logo below."}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <div
          className={`relative flex h-20 w-44 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-white ${pending ? "g2-logo-busy" : ""}`}
          aria-label={shown ? "Logo preview" : "No logo yet"}
          aria-busy={pending || undefined}
        >
          {[trail.from, shown].map((src, index) => {
            const leaving = index === 0;
            if (leaving && !src) return null;
            return src
              // Same key before and after, so the leaving picture keeps its loaded element.
              // eslint-disable-next-line @next/next/no-img-element
              ? <img key={src} src={src} alt={leaving ? "" : "Logo preview"} aria-hidden={leaving || undefined}
                  className={`max-h-16 max-w-40 object-contain ${leaving ? "g2-logo-out" : "g2-logo-in"}`}
                  onAnimationEnd={leaving ? () => setTrail(t => ({ ...t, from: null })) : undefined} />
              : <span key="empty" className="g2-fade px-2 text-center text-xs font-medium text-slate-400">No logo yet</span>;
          })}
          {pending && <Progress edge label={copy.uploading}/>}
        </div>

        {mayEdit ? (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={input}
              type="file"
              accept="image/png,image/webp"
              disabled={pending}
              onChange={(event) => choose(event.target.files?.[0] ?? null)}
              className="sr-only"
              id="shop-logo-file"
              aria-label="Choose a logo picture"
            />
            <Button ref={chooser} variant="secondary" disabled={pending} state={chooserState} onClick={() => input.current?.click()}>
              {current ? "Replace logo" : "Choose a logo"}
            </Button>
            {file && <Button variant="accent" busy={pending} onClick={upload}>Save logo</Button>}
            {file && <Button variant="quiet" disabled={pending} onClick={() => { setFile(null); if (input.current) input.current.value = ""; }}>Cancel</Button>}
            {current && !file && <Button variant="danger" disabled={pending} onClick={remove}>Remove logo</Button>}
          </div>
        ) : (
          <p className="text-xs font-medium text-slate-500">Only the Owner or a Manager can change the logo.</p>
        )}
      </div>

      <p className="mt-2 text-xs font-medium text-slate-500">
        PNG or WebP, up to 1MB, at least 64 pixels. A transparent background looks best on both the light header and dark footer.
      </p>
      <NoticeSlot message={problem} gap="pt-2"/>
    </div>
  );
}
