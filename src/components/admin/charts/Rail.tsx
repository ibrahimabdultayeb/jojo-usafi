"use client";

import { Crossfade, useChartMotion } from "./motion";
import { coverDays } from "./meterScale";
import styles from "./Rail.module.css";

type Props = {
  share: number | null;
  tone?: "accent" | "positive" | "negative" | "muted" | "warning";
  label: string;
  text: string;
  divided?: boolean;
};

export function Rail({ share, tone = "accent", label, text, divided }: Props) {
  const reduced = useChartMotion();
  const maximum = divided ? coverDays : 100;
  return <span className={styles.meter}>
    <span className={styles.track} {...(share === null ? { "aria-hidden": true } : {
      role: "meter", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": maximum,
      "aria-valuenow": Number((share * maximum).toFixed(4)), "aria-valuetext": text,
    })}>
      <Crossfade id={reduced ? String(share) + tone : "rail"}>
        <span className={styles.fill} style={{ transform: "scaleX(" + (share ?? 0) + ")", background: "var(--" + tone + ")" }}/>
      </Crossfade>
      {divided && <span className={styles.divisions} aria-hidden>
        {Array.from({ length: coverDays }, (_, i) => <span key={i}/>)}
      </span>}
    </span>
    <span aria-hidden={share !== null}><Crossfade id={text}>{text}</Crossfade></span>
  </span>;
}
