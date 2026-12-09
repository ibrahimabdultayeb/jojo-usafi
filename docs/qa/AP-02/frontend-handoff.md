# AP-02 Frontend handoff

No storefront component change is required for this bounded fix. ProductPhoto already supplies sizes for thumb, card and detail, and keeps object-contain. The images configuration was preventing those hints from producing responsive candidates.

Keep the existing sizes attributes in src/components/product/ProductPhoto.tsx. The isolated fixture uses the real component and measures its existing hints at 390/1440/3440 CSS px, DPR 1/2. Its surrounding widths are controlled test contexts, not a whole-storefront layout audit.

Integration check: confirm actual card/detail container widths still agree with their hints in the integrated storefront, especially the 560px detail hint and 250px wide-screen card hint. If a separate layout change alters those widths, the component owner should update the corresponding sizes value to the measured container width. AP-02 does not propose a speculative replacement value.

The new remote allow-list covers the configured origin under /storage/v1/object/public/**. Blob/data upload previews remain unoptimized by Next itself. Private/signed storage URLs are intentionally excluded; do not broaden the allow-list for them without reviewing the access contract.
