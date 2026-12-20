import { getPreviewState } from "@/lib/site-preview";
import { getDictionary, type Locale } from "@/lib/i18n";

/**
 * The bar that says "this is not what customers see".
 *
 * Drawn only when the staff-only website preview is on AND the viewer is still
 * signed-in staff (`getPreviewState` checks both), so a customer can never be
 * shown it, and a draft can never be shown without it.
 */
export async function PreviewBar({ locale }: { locale: Locale }) {
  const preview = await getPreviewState();
  if (!preview.active) return null;
  const t = getDictionary(locale).websitePreview;

  return (
    <div
      role="status"
      data-website-preview="on"
      style={{
        position: "sticky", top: 0, zIndex: 80, display: "flex", flexWrap: "wrap", alignItems: "center",
        justifyContent: "center", gap: "0.5rem 1rem", padding: "0.5rem 1rem", background: "#b45309",
        color: "#fff", fontSize: "0.875rem", fontWeight: 700, textAlign: "center",
      }}
    >
      <strong>{t.label}</strong>
      <span style={{ fontWeight: 500 }}>{preview.hasDraft ? t.withDraft : t.noDraft}</span>
      {/* A plain link on purpose: this is an API route, and <Link> would prefetch it. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/api/website-preview?mode=off" style={{ color: "#fff", textDecoration: "underline" }}>{t.exit}</a>
    </div>
  );
}
