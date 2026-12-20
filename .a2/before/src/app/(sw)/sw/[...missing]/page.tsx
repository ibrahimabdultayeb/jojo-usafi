import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n";
export const metadata = { title: getDictionary("sw").meta.notFoundTitle, robots: { index: false }, alternates: { canonical: null, languages: {} } };
// Outside (browse)/loading.tsx so the status is sent before streaming.
export default function MissingPage() { notFound(); }
