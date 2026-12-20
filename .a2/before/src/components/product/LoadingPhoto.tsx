"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./LoadingPhoto.module.css";

/** Cover the reserved square until Next has decoded this specific source. */
export function LoadingPhoto({ alt, card, ...props }: ImageProps & { card?: boolean }) {
  const [pending, setPending] = useState(true);
  const [skeleton, setSkeleton] = useState(false);
  const since = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!card || !pending || !matchMedia("(max-width: 1023.98px)").matches) return;
    timer.current = window.setTimeout(() => {
      since.current = performance.now();
      setSkeleton(true);
    }, 300);
    return () => clearTimeout(timer.current);
  }, [card, pending]);
  function finish() {
    clearTimeout(timer.current);
    const remaining = since.current ? 400 - (performance.now() - since.current) : 0;
    if (remaining > 0) timer.current = window.setTimeout(() => setPending(false), remaining);
    else setPending(false);
  }
  return (
    <>
      <Image {...props} alt={alt} onLoad={finish} onError={finish} />
      <span aria-hidden className={styles.placeholder} data-pending={pending} data-skeleton={skeleton} />
    </>
  );
}
