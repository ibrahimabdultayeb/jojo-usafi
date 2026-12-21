/**
 * Staff devices are left out of website counts (analytics plan S0a, DQ2).
 *
 * One value in this browser's localStorage. It is a yes/no, never an ID, and the
 * tracker only reads it; it is never sent anywhere.
 *
 *   "1"     a staff device: the tracker records nothing
 *   "0"     a staff device whose user chose "Counted" in Store Settings
 *   absent  any other browser: counted as usual
 *
 * Signing in to the admin (or opening it while signed in) marks the browser,
 * but never overrides a choice somebody made on purpose.
 */
export const STAFF_DEVICE_KEY = "jojo.staff-device";

export type DeviceCounting = "skip" | "count";
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function local(): Store | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** null: this browser was never marked, or it does not allow storage. */
export function readCounting(store: Store | null = local()): DeviceCounting | null {
  try {
    const value = store?.getItem(STAFF_DEVICE_KEY);
    return value === "1" ? "skip" : value === "0" ? "count" : null;
  } catch {
    return null;
  }
}

/** The tracker's check. Blocked storage reads as "not a staff device". */
export function isStaffDevice(store: Store | null = local()): boolean {
  return readCounting(store) === "skip";
}

/** Marks a staff browser unless a choice already exists. True only if this call set it. */
export function markStaffDevice(store: Store | null = local()): boolean {
  try {
    if (!store || readCounting(store) !== null) return false;
    store.setItem(STAFF_DEVICE_KEY, "1");
    return store.getItem(STAFF_DEVICE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Undoes markStaffDevice() after a failed sign-in. Never touches a "Counted" choice. */
export function unmarkStaffDevice(store: Store | null = local()): void {
  try {
    if (store?.getItem(STAFF_DEVICE_KEY) === "1") store.removeItem(STAFF_DEVICE_KEY);
  } catch { /* Storage refused: nothing was stored either. */ }
}

/** The Store Settings switch. False when the browser refuses to store the choice. */
export function setCounting(choice: DeviceCounting, store: Store | null = local()): boolean {
  const value = choice === "skip" ? "1" : "0";
  try {
    if (!store) return false;
    store.setItem(STAFF_DEVICE_KEY, value);
    return store.getItem(STAFF_DEVICE_KEY) === value;
  } catch {
    return false;
  }
}
