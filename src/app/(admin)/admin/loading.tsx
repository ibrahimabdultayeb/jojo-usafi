"use client";

import { useContext } from "react";
import { usePathname } from "next/navigation";
import { can } from "@/lib/admin/permissions";
import { AdminRoleContext } from "@/components/admin/AdminShell";
import { AdminLoadingState } from "@/components/admin/AdminState";
import { BandsSkeleton, InsightSkeleton } from "@/components/admin/overview/DashboardCard";
import styles from "@/components/admin/overview/overview.module.css";

export default function LoadingAdminPage() {
  const role = useContext(AdminRoleContext);
  if (usePathname() !== "/admin") return <AdminLoadingState />;
  return <div className={styles.dashboard} aria-busy="true">
    <div className={styles.header} aria-hidden="true">
      <span className={styles.placeholder} style={{ width: "32%", height: 64 }}/>
      <span className={styles.placeholder} style={{ width: "52%", height: 64 }}/>
    </div>
    <BandsSkeleton finance={can(role, "analytics.view")}/>
    <div className={`${styles.grid} ${styles.trendRow}`}>
      <InsightSkeleton/><InsightSkeleton pipeline/>
    </div>
  </div>;
}
