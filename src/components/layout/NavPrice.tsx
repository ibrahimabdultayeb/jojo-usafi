import { formatAmount } from "@/lib/format";
import { site } from "@/lib/site";

export function NavPrice({ amount }: { amount: number }) {
  return <strong className="nav-price"><small>{site.currency}</small> {formatAmount(amount)}</strong>;
}
