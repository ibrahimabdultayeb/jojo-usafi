import { AnimatedList } from "@/components/ui/AnimatedList";
import { Card } from "@/components/admin/ui";
import { AdminIcon, type AdminIconName } from "@/components/admin/kit/AdminIcon";

/** A placeholder that explains what will be here, rather than an empty page. */
export function ComingSoon({
  icon,
  title,
  body,
  bullets,
}: {
  icon: AdminIconName;
  title: string;
  body: string;
  bullets: string[];
}) {
  return (
    <Card className="p-6">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <AdminIcon name={icon} size={24} />
      </span>
      <h2 className="mt-4 font-display text-lg font-bold text-slate-900">{title}</h2>
      <p className="mt-1.5 text-sm font-medium text-slate-500">{body}</p>
      <AnimatedList as="ul" className="mt-4 space-y-2">
        {bullets.map((bullet) => (
          <li key={bullet} className="flex items-start gap-2.5 text-sm font-semibold text-slate-700">
            <AdminIcon name="check" className="mt-0.5 shrink-0 text-brand-600" size={16} />
            {bullet}
          </li>
        ))}
      </AnimatedList>
    </Card>
  );
}
