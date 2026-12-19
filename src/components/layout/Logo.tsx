"use client";

import Link from "@/components/ui/LoadingLink";
import Image from "next/image";
import { useLocale } from "@/lib/i18n/client";
import type { SiteLogo } from "@/lib/site-logo";

/**
 * The shop logo. With no `logo` it is the built-in mark and wordmark; with one
 * (uploaded in Admin → Settings) it is that picture instead, at a fixed height
 * so a wide wordmark cannot push the header around.
 */
export function Logo({ compact = false, logo = null, onClick }: { compact?: boolean; logo?: SiteLogo | null; onClick?: () => void }) {
  const { t, path } = useLocale();
  const height = compact ? 36 : 42;

  return (
    <Link
      href={path("/")}
      onClick={onClick}
      data-qa-anchor={compact ? undefined : "logo"}
      className="showroom-logo flex min-h-11 shrink-0 items-center gap-2 lg:gap-2.5"
      aria-label={t.header.homeLabel}
    >
      {logo ? (
        // A plain <img>: the file is already a small, validated picture on our
        // own storage, and it must not depend on the image optimiser being on.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logo.url}
          alt=""
          data-shop-logo="custom"
          height={height}
          width={logo.width && logo.height ? Math.round((logo.width / logo.height) * height) : undefined}
          style={{ height, width: "auto", maxWidth: compact ? 160 : 190, objectFit: "contain" }}
        />
      ) : (
        <>
          <Image src="/showroom/jojo-usafi.webp" alt="" width={42} height={42} />
          <span
            className={`font-display leading-none font-extrabold tracking-tight ${
              compact ? "text-lg" : "hidden text-lg min-[360px]:block lg:text-xl"
            }`}
          >
            JOJO <span>USAFI</span>
          </span>
        </>
      )}
    </Link>
  );
}
