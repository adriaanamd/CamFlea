import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const stylesPath = path.resolve(process.cwd(), "src/styles.css");

const EXPECTED_CASCADE_NAMES = [
  "base/tokens-and-reset.css",
  "shell/header.css",
  "shared/feedback-and-status.css",
  "shell/sidebar-and-header.css",
  "shell/legacy-layout.css",
  "shared/page-headings-and-catalog.css",
  "profiles/public-profile.css",
  "listings/cards-and-empty-states.css",
  "shared/forms.css",
  "transactions/transaction-list.css",
  "messages/legacy-conversations.css",
  "notifications/notification-list.css",
  "profiles/profile-and-owned-listings.css",
  "admin/legacy-report-summary.css",
  "auth/authentication.css",
  "listings/legacy-detail-and-responsive.css",
  "notifications/toolbar.css",
  "admin/report-page.css",
  "shared/error-pages.css",
  "shared/feature-page-layout.css",
  "messages/page-layout.css",
  "browse/search-and-filters.css",
  "messages/conversations-and-thread.css",
  "listings/detail-and-gallery.css",
  "shell/sidebar-layout.css",
  "shell/navigation.css",
  "shell/navigation-responsive.css",
  "landing/header-and-navigation.css",
  "landing/hero.css",
  "landing/featured-listing.css",
  "landing/sections-and-categories.css",
  "landing/catalog-controls.css",
  "landing/product-cards.css",
  "landing/catalog-states.css",
  "landing/marketplace-information.css",
  "landing/footer-and-quick-view.css",
  "landing/responsive.css",
  "admin/workspace.css",
  "admin/analytics.css",
  "admin/controls.css",
  "admin/user-management.css",
  "admin/listing-management.css",
  "admin/report-management.css",
  "auth/account-status.css",
  "admin/listing-preview.css",
  "admin/transactions-and-pagination.css",
  "admin/responsive.css",
  "shell/logout-and-dark-mode.css",
  "base/program-themes.css",
  "admin/api-docs-overview.css",
  "admin/api-docs-operations.css",
];

describe("CSS cascade ordering", () => {
  it("preserves the exact stylesheet import sequence", () => {
    const css = readFileSync(stylesPath, "utf8");
    const imports = [...css.matchAll(/@import\s+"\.\/(?:app\/)?styles\/([^"]+)";/g)].map(
      (match) => match[1],
    );

    expect(imports).toEqual(EXPECTED_CASCADE_NAMES);
  });
});
