import type { Database as Generated, Json } from "./database.types";

export type { Json };

// PostgreSQL's function catalogue omits argument and return nullability.
// Keep the existing SQL contracts for clearing optional settings, creating
// a first draft and reporting stale edits across full CLI regenerations.
type RPC = Generated["public"]["Functions"];
type NullableArgs<F extends keyof RPC, Keys extends keyof RPC[F]["Args"]> = {
  [K in keyof RPC[F]["Args"]]: RPC[F]["Args"][K] | (K extends Keys ? null : never);
};
type SettingsFunctions = {
  jojo_set_shop_logo: {
    Args: NullableArgs<"jojo_set_shop_logo", "p_media_id">;
    Returns: RPC["jojo_set_shop_logo"]["Returns"];
  };
  jojo_save_social_links: {
    Args: NullableArgs<"jojo_save_social_links", "p_instagram" | "p_facebook" | "p_tiktok">;
    Returns: RPC["jojo_save_social_links"]["Returns"] | null;
  };
  jojo_save_website_draft: {
    Args: NullableArgs<"jojo_save_website_draft", "p_version">;
    Returns: RPC["jojo_save_website_draft"]["Returns"] | null;
  };
  jojo_publish_website_draft: {
    Args: RPC["jojo_publish_website_draft"]["Args"];
    Returns: RPC["jojo_publish_website_draft"]["Returns"] | null;
  };
};
export type Database = Omit<Generated, "public"> & {
  public: Omit<Generated["public"], "Functions"> & {
    Functions: Omit<RPC, keyof SettingsFunctions> & SettingsFunctions;
  };
};

/* --------------------------------------------------------------- accessors */

type PublicSchema = Database["public"];

/** `Tables<"orders">` reads better than the full path at every call site. */
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"];
export type Views<T extends keyof PublicSchema["Views"]> = PublicSchema["Views"][T]["Row"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];

/** The database's own functions, as the storefront and admin will call them. */
export type Functions<T extends keyof PublicSchema["Functions"]> = PublicSchema["Functions"][T];

/* -------------------------------------------------------------- enum types */

export type CatalogueLifecycle = Enums<"catalogue_lifecycle">;
export type MediaRoleValue = Enums<"media_role">;
export type InventoryMovementKindValue = Enums<"inventory_movement_kind">;
export type OrderStateValue = Enums<"order_state">;
export type PaymentPreferenceValue = Enums<"payment_preference">;
export type PaymentMethodValue = Enums<"payment_method">;
export type PaymentStatusValue = Enums<"payment_status">;
export type OrderEventKindValue = Enums<"order_event_kind">;
export type ActorTypeValue = Enums<"actor_type">;
export type AdminRoleValue = Enums<"admin_role">;
export type SyncSourceValue = Enums<"sync_source">;
export type SyncDirectionValue = Enums<"sync_direction">;
export type SyncOperationValue = Enums<"sync_operation">;
export type SyncStatusValue = Enums<"sync_status">;
export type SyncConflictResolutionValue = Enums<"sync_conflict_resolution">;
export type AnalyticsEventKindValue = Enums<"analytics_event_kind">;

/* ------------------------------------------------------------ catalogue rows */

export type LocaleRow = Tables<"locales">;
export type PackTypeRow = Tables<"pack_types">;
export type SupplierRow = Tables<"suppliers">;
export type BrandRow = Tables<"brands">;
export type CategoryRow = Tables<"categories">;
export type MediaAssetRow = Tables<"media_assets">;
export type ProductFamilyRow = Tables<"product_families">;
export type ProductOptionAxisRow = Tables<"product_option_axes">;
export type ProductOptionValueRow = Tables<"product_option_values">;
export type ProductFamilyAxisRow = Tables<"product_family_axes">;
export type ProductRow = Tables<"products">;
export type ProductOptionAssignmentRow = Tables<"product_option_assignments">;
export type ProductMediaRow = Tables<"product_media">;
export type ProductContentRow = Tables<"product_content">;
export type CategoryContentRow = Tables<"category_content">;

/* ------------------------------------------------------------------- stock */

export type InventoryRow = Tables<"inventory">;
export type InventoryMovementRow = Tables<"inventory_movements">;

/* -------------------------------------------------------- people and places */

export type CustomerRow = Tables<"customers">;
export type CustomerAddressRow = Tables<"customer_addresses">;
export type DeliveryZoneRow = Tables<"delivery_zones">;

/* ---------------------------------------------------------------- commerce */

export type OrderRow = Tables<"orders">;
export type OrderItemRow = Tables<"order_items">;
export type OrderEventRow = Tables<"order_events">;

/* --------------------------------------------------------- staff and audit */

export type AdminProfileRow = Tables<"admin_profiles">;
export type AuditEventRow = Tables<"audit_events">;

/* --------------------------------------------- synchronisation and analytics */

export type SyncJobRow = Tables<"sync_jobs">;
export type SyncEventRow = Tables<"sync_events">;
export type SyncStateRow = Tables<"sync_state">;
export type SyncConflictRow = Tables<"sync_conflicts">;
export type AnalyticsEventRow = Tables<"analytics_events">;

/* ------------------------------------------------------------------- views */

/**
 * The public shelf: active, storefront-visible, and photographed. Note the
 * nullability — PostgreSQL cannot prove a column of a view is non-null, so the
 * generated types say `| null` where the underlying table says otherwise. That
 * is the database being honest about what it can guarantee, not a mistake.
 */
export type ProductShelfRow = Views<"product_shelf">;
export type InventoryLedgerCheckRow = Views<"inventory_ledger_check">;
