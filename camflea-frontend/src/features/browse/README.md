# Browse feature

- `catalog/` owns the signed-in browse page, filters, saved preferences, and marketplace help.
- `landing/` owns the public storefront, its sections, listing presentation, and landing-specific content.
- `search/` owns shared listing filtering, sorting, and search ranking used by both pages.

Listing price formatting belongs to `features/listings/format-listing-price.ts`
because browse, listings, and admin all display it. Marketplace requests still
use `camflea-api.ts`; browser preferences contain only local UI state.
