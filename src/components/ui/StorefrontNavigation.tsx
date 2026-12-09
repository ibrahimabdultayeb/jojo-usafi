"use client";
import type { ReactNode } from "react";
import { useLocale } from "@/lib/i18n/client";
import { NavigationFeedbackProvider, useNavigationFeedback } from "./NavigationFeedback";
import { WorkspaceLoader } from "./WorkspaceLoader";

function Feedback() {
  const feedback = useNavigationFeedback();
  const { t } = useLocale();
  return feedback?.pending ? <WorkspaceLoader label={t.common.loading} overlay /> : null;
}
export function StorefrontNavigation({ children }: { children: ReactNode }) {
  return <NavigationFeedbackProvider>{children}<Feedback /></NavigationFeedbackProvider>;
}
