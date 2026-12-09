import { createElement } from "react";
export const useRouter = () => ({ refresh: () => { window.dispatchEvent(new Event("fixture-retry")); } });
export const usePathname = () => "/admin/inventory";
export const useLinkStatus = () => ({ pending: false });
export default function Link({ children, href, ...props }: React.ComponentProps<"a">) { return createElement("a", { ...props, href }, children); }
