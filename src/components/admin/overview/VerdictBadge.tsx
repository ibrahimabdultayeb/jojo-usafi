import { getDictionary, type Locale } from "@/lib/i18n";
import type { CoverageState, Verdict } from "@/lib/admin/progress/index";
import { AdminIcon } from "../kit/AdminIcon";
import styles from "./weekly.module.css";

// All Overview headline metrics are higher-is-better. Neutral results have no arrow.
export function VerdictBadge({ status, locale }: { status: Verdict | CoverageState; locale: Locale }) {
  const { adminProgress: { verdicts, states }, adminOverview: { weekly } } = getDictionary(locale);
  const label = status === "tooEarly" ? weekly.early
    : status === "better" || status === "worse" || status === "same" ? verdicts[status] : states[status];
  return <span className={styles.badge} data-verdict={status}>
    {status === "better" || status === "worse"
      ? <AdminIcon name={status === "better" ? "arrowUp" : "arrowDown"} size={16}/>
      : <i aria-hidden/>}
    {label}
  </span>;
}
