"use client";

import { useContext } from "react";
import { usePathname } from "next/navigation";
import { can } from "@/lib/admin/permissions";
import { AdminRoleContext } from "@/components/admin/AdminShell";
import { AdminLoadingState } from "@/components/admin/AdminState";
import { BandsSkeleton, InsightSkeleton, QueueSkeleton } from "@/components/admin/overview/DashboardCard";
import styles from "@/components/admin/overview/overview.module.css";

export default function LoadingAdminPage() {
  const role = useContext(AdminRoleContext);
  if (usePathname() !== "/admin") return <AdminLoadingState />;
  const finance = can(role, "analytics.view");
  return <div className={styles.dashboard} aria-busy="true">
    <div className={styles.header} aria-hidden="true">
      <span className={styles.placeholder} style={{ width: "32%", height: 64 }}/>
      <span className={styles.placeholder} style={{ width: "52%", height: 64 }}/>
    </div>
    <BandsSkeleton finance={finance}/>
    <div className={`${styles.grid} ${styles.trendRow}`}>
      <InsightSkeleton/><InsightSkeleton pipeline/>
    </div>
    <div className={`${styles.grid} ${styles.pair}`}><QueueSkeleton/><QueueSkeleton/></div>
    <QueueSkeleton/>
    <div className={`${styles.grid} ${finance ? styles.thirds : styles.pair}`}>
      <QueueSkeleton rows={4}/>{finance && <QueueSkeleton rows={3}/>}<QueueSkeleton rows={finance ? 4 : 2}/>
    </div>
  </div>;
}
