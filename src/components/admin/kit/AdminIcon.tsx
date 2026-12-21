import { createElement } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon";
import Album01Icon from "@hugeicons/core-free-icons/Album01Icon";
import AlertCircleIcon from "@hugeicons/core-free-icons/AlertCircleIcon";
import ArchiveArrowDownIcon from "@hugeicons/core-free-icons/ArchiveArrowDownIcon";
import ArchiveArrowUpIcon from "@hugeicons/core-free-icons/ArchiveArrowUpIcon";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import ArrowDown02Icon from "@hugeicons/core-free-icons/ArrowDown02Icon";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ArrowLeft02Icon from "@hugeicons/core-free-icons/ArrowLeft02Icon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import ArrowRight02Icon from "@hugeicons/core-free-icons/ArrowRight02Icon";
import ArrowUp01Icon from "@hugeicons/core-free-icons/ArrowUp01Icon";
import ArrowUp02Icon from "@hugeicons/core-free-icons/ArrowUp02Icon";
import ArrowUpRight03Icon from "@hugeicons/core-free-icons/ArrowUpRight03Icon";
import BanIcon from "@hugeicons/core-free-icons/BanIcon";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import CallIcon from "@hugeicons/core-free-icons/CallIcon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import ChartColumnIncreasingIcon from "@hugeicons/core-free-icons/ChartColumnIncreasingIcon";
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon";
import CheckmarkBadge01Icon from "@hugeicons/core-free-icons/CheckmarkBadge01Icon";
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon";
import ClipboardClockIcon from "@hugeicons/core-free-icons/ClipboardClockIcon";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon";
import DashboardSquare02Icon from "@hugeicons/core-free-icons/DashboardSquare02Icon";
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon";
import DeliveryTruck02Icon from "@hugeicons/core-free-icons/DeliveryTruck02Icon";
import EqualSignIcon from "@hugeicons/core-free-icons/EqualSignIcon";
import FilterIcon from "@hugeicons/core-free-icons/FilterIcon";
import HistoryIcon from "@hugeicons/core-free-icons/HistoryIcon";
import Image02Icon from "@hugeicons/core-free-icons/Image02Icon";
import InformationCircleIcon from "@hugeicons/core-free-icons/InformationCircleIcon";
import InternetIcon from "@hugeicons/core-free-icons/InternetIcon";
import Link01Icon from "@hugeicons/core-free-icons/Link01Icon";
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon";
import LockKeyholeIcon from "@hugeicons/core-free-icons/LockKeyholeIcon";
import Logout03Icon from "@hugeicons/core-free-icons/Logout03Icon";
import MapsLocation01Icon from "@hugeicons/core-free-icons/MapsLocation01Icon";
import Menu01Icon from "@hugeicons/core-free-icons/Menu01Icon";
import MessageSquareWarningIcon from "@hugeicons/core-free-icons/MessageSquareWarningIcon";
import MinusSignIcon from "@hugeicons/core-free-icons/MinusSignIcon";
import Money01Icon from "@hugeicons/core-free-icons/Money01Icon";
import MoneyReceive01Icon from "@hugeicons/core-free-icons/MoneyReceive01Icon";
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon";
import Package03Icon from "@hugeicons/core-free-icons/Package03Icon";
import PackageMinusIcon from "@hugeicons/core-free-icons/PackageMinusIcon";
import PackageOpenIcon from "@hugeicons/core-free-icons/PackageOpenIcon";
import PackageOutOfStockIcon from "@hugeicons/core-free-icons/PackageOutOfStockIcon";
import PackageProcessIcon from "@hugeicons/core-free-icons/PackageProcessIcon";
import PanelLeftCloseIcon from "@hugeicons/core-free-icons/PanelLeftCloseIcon";
import PanelLeftOpenIcon from "@hugeicons/core-free-icons/PanelLeftOpenIcon";
import PencilEdit02Icon from "@hugeicons/core-free-icons/PencilEdit02Icon";
import Refresh03Icon from "@hugeicons/core-free-icons/Refresh03Icon";
import Remove02Icon from "@hugeicons/core-free-icons/Remove02Icon";
import RotateCcwIcon from "@hugeicons/core-free-icons/RotateCcwIcon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import SecurityCheckIcon from "@hugeicons/core-free-icons/SecurityCheckIcon";
import Settings02Icon from "@hugeicons/core-free-icons/Settings02Icon";
import ShoppingBag01Icon from "@hugeicons/core-free-icons/ShoppingBag01Icon";
import Store02Icon from "@hugeicons/core-free-icons/Store02Icon";
import Tag01Icon from "@hugeicons/core-free-icons/Tag01Icon";
import Tap01Icon from "@hugeicons/core-free-icons/Tap01Icon";
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon";
import TruckReturnIcon from "@hugeicons/core-free-icons/TruckReturnIcon";
import Undo02Icon from "@hugeicons/core-free-icons/Undo02Icon";
import Upload04Icon from "@hugeicons/core-free-icons/Upload04Icon";
import UserMultipleIcon from "@hugeicons/core-free-icons/UserMultipleIcon";
import UserShield01Icon from "@hugeicons/core-free-icons/UserShield01Icon";
import ViewIcon from "@hugeicons/core-free-icons/ViewIcon";
import ViewOffSlashIcon from "@hugeicons/core-free-icons/ViewOffSlashIcon";
import WarehouseIcon from "@hugeicons/core-free-icons/WarehouseIcon";

// Import subpaths so a client never pulls in the full free icon catalogue.
export const adminGlyphs = {
  // Workspace
  overview: DashboardSquare02Icon,
  orders: ShoppingBag01Icon,
  orderIssues: MessageSquareWarningIcon,
  products: Tag01Icon,
  inventory: WarehouseIcon,
  customers: UserMultipleIcon,
  reports: ChartColumnIncreasingIcon,
  progress: ChartLineData01Icon,
  deliveryZones: MapsLocation01Icon,
  catalogueSync: Refresh03Icon,
  mediaLibrary: Album01Icon,
  team: UserShield01Icon,
  storeSettings: Settings02Icon,
  activityLog: HistoryIcon,
  website: InternetIcon,
  viewStore: Store02Icon,
  signOut: Logout03Icon,

  // Navigation
  // In this set PanelLeftOpen points left and PanelLeftClose points right.
  collapse: PanelLeftOpenIcon,
  expand: PanelLeftCloseIcon,
  menu: Menu01Icon,
  more: MoreHorizontalIcon,
  search: Search01Icon,
  filter: FilterIcon,
  close: Cancel01Icon,
  info: InformationCircleIcon,
  chevronDown: ArrowDown01Icon,
  chevronUp: ArrowUp01Icon,
  chevronLeft: ArrowLeft01Icon,
  chevronRight: ArrowRight01Icon,
  arrowLeft: ArrowLeft02Icon,
  arrowRight: ArrowRight02Icon,
  arrowUp: ArrowUp02Icon,
  arrowDown: ArrowDown02Icon,
  unchanged: EqualSignIcon,
  arrowUpRight: ArrowUpRight03Icon,

  // Order and stock status
  /** When an order was placed (a date, not a wait: "pending" keeps the clock). */
  placed: Calendar03Icon,
  toConfirm: ClipboardClockIcon,
  deliveryFailed: TruckReturnIcon,
  toPrepare: PackageOpenIcon,
  preparing: PackageProcessIcon,
  outForDelivery: DeliveryTruck02Icon,
  toCollect: MoneyReceive01Icon,
  completed: CheckmarkCircle02Icon,
  cancelled: BanIcon,
  lowStock: PackageMinusIcon,
  outOfStock: PackageOutOfStockIcon,

  // Actions and feedback
  money: Money01Icon,
  phone: CallIcon,
  address: Location01Icon,
  package: Package03Icon,
  photo: Image02Icon,
  plus: Add01Icon,
  minus: MinusSignIcon,
  archive: ArchiveArrowDownIcon,
  unarchive: ArchiveArrowUpIcon,
  trash: Delete02Icon,
  edit: PencilEdit02Icon,
  check: Tick02Icon,
  mixed: Remove02Icon,
  success: CheckmarkBadge01Icon,
  error: AlertCircleIcon,
  pending: Clock01Icon,
  undo: Undo02Icon,
  hold: Tap01Icon,
  reset: RotateCcwIcon,
  publish: Upload04Icon,
  copy: Copy01Icon,
  link: Link01Icon,
  security: SecurityCheckIcon,
  lock: LockKeyholeIcon,
  showPassword: ViewIcon,
  hidePassword: ViewOffSlashIcon,
} as const;

export type AdminIconName = keyof typeof adminGlyphs;

export interface AdminIconProps {
  name: AdminIconName;
  /** Inline controls, navigation (default), or a prominent standalone mark. */
  size?: 16 | 20 | 24;
  className?: string;
  /** Localized accessible name, only when the surrounding control has no text of its own. */
  label?: string;
}

// On a 24-unit grid, 1.8 keeps small strokes legible and leaves room inside detailed shapes.
const strokeWidth = 1.8;

export function AdminIcon({ name, size = 20, className, label }: AdminIconProps) {
  const title = label?.trim();
  return createElement(HugeiconsIcon, {
    icon: adminGlyphs[name],
    size,
    strokeWidth,
    color: "currentColor",
    className: className ?? "inline-block align-middle",
    // Keep the scale even inside older controls that style every descendant SVG.
    style: { width: size, height: size, strokeWidth, flexShrink: 0 },
    focusable: "false",
    "aria-hidden": title ? undefined : true,
    role: title ? "img" : undefined,
    "aria-label": title || undefined,
  });
}
