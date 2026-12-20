import type { Metadata } from "next";
import { NotFoundView } from "@/views/NotFoundView";
import { getDictionary } from "@/lib/i18n";
export const metadata: Metadata = { title: getDictionary("sw").meta.notFoundTitle, robots: { index: false }, alternates: { canonical: null, languages: {} } };
export default function NotFound() { return <NotFoundView locale="sw" />; }
