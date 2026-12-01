import Link from "@/components/ui/LoadingLink";
import { AdminState } from "@/components/admin/AdminState";
export default function NotFound() {
  return <AdminState heading="h1" icon="search" title="We couldn’t find that page" body="The link may be outdated, or this item may no longer be available." action={<Link href="/admin" className="admin-link-button">Back to overview</Link>}/>;
}
