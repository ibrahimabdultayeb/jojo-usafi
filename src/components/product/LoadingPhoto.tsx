"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import styles from "./LoadingPhoto.module.css";

/** Cover the reserved square until Next has decoded this specific source. */
export function LoadingPhoto({ alt, ...props }: ImageProps) {
  const [pending, setPending] = useState(true);
  return (
    <>
      <Image {...props} alt={alt} onLoad={() => setPending(false)} onError={() => setPending(false)} />
      <span aria-hidden className={styles.placeholder} data-pending={pending} />
    </>
  );
}
