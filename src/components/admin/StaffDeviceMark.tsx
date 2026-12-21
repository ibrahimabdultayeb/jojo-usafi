"use client";

import { useEffect } from "react";
import { markStaffDevice } from "@/lib/analytics/staff-device";

/**
 * Rendered only for a signed-in staff member. Covers sessions that began before
 * sign-in marked devices (analytics S0a). A "Counted" choice is left as it is.
 */
export function StaffDeviceMark() {
  useEffect(() => { markStaffDevice(); }, []);
  return null;
}
