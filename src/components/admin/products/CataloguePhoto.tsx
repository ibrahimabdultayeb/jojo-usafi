"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AdminIcon } from "../kit/AdminIcon";
import styles from "./ProductsList.module.css";

// Native lazy-loading preloads several screens, including hidden phone lanes.
// Keep the fixed photo slot, but mount each image only on first intersection.
export function CataloguePhoto({ src, large = false }: { src?: string | null; large?: boolean }) {
  const slot = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!src || seen) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setSeen(true);
      }
    });
    observer.observe(slot.current!);
    return () => observer.disconnect();
  }, [src, seen]);

  const size = large ? 48 : 40;
  return <span ref={slot} data-empty={src ? undefined : ""} className={large
    ? styles.photo + " admin-product-thumbnail" : "inventory-photo" + (src ? "" : " inventory-photo-missing")}>
    {!src ? <AdminIcon name="photo"/> : seen &&
      <Image src={src} width={size} height={size} sizes={size + "px"} alt=""/>}
  </span>;
}
