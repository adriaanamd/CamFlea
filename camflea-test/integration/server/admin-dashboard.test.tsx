import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { AdminDashboard } from "@/features/admin/workspace/admin-dashboard";
import type { AdminWorkspaceData } from "@/features/admin/workspace/admin-actions";
import {
  buildAdminAnalytics,
  type AdminListing,
  type AdminReport,
  type AdminTransaction,
  type AdminUser,
} from "@/features/admin/workspace/admin-dashboard-data";

const supabaseMocks = vi.hoisted(() => ({
  invoke: vi.fn(),
}));
const toastMock = vi.hoisted(() => ({
  success: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: supabaseMocks.invoke } },
}));

vi.mock("@/lib/notifications", () => ({ showSuccessToast: toastMock.success }));

const emptyAnalytics: AdminWorkspaceData["analytics"] = {
  usersByYear: [],
  studentsByProgram: [],
  listingsByCategory: [],
  listingsByStatus: [],
  listingsByCondition: [],
  listingsByPriceType: [],
  listingsByPriceRange: [],
  transactionsByStatus: [],
  reportsByReason: [],
  listingsByMonth: [],
  averageDaysToSell: null,
};

const workspace: AdminWorkspaceData = {
  users: [],
  listings: [],
  transactions: [],
  reports: [],
  analytics: emptyAnalytics,
};

const user: AdminUser = {
  user_id: "11111111-1111-4111-8111-111111111111",
  email: "student@example.com",
  first_name: "Student",
  last_name: "Example",
  school: "Columban College",
  program: "BSIT",
  year_level: "2nd year",
  profile_image: null,
  bio: null,
  is_banned: false,
  status: "active",
  reason: null,
  warning_count: 0,
  restriction_expires_at: null,
  listing_count: 0,
  available_listing_count: 0,
  sold_listing_count: 0,
  transaction_count: 0,
  completed_purchase_count: 0,
  message_count: 0,
  report_count: 0,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

const listing = {
  id: "22222222-2222-4222-8222-222222222222",
  title: "Calculus book",
  description: "A useful textbook",
  category: "Books & School Supplies",
  condition: "Good",
  price_type: "single",
  price: 500,
  price_min: null,
  price_max: null,
  photos: [],
  meeting_place: "Library",
  status: "available",
  is_pinned: false,
  is_verified: false,
  seller_id: user.user_id,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
} as AdminListing;

const hiddenPriceListing: AdminListing = {
  ...listing,
  id: "44444444-4444-4444-8444-444444444444",
  title: "Campus jacket",
  price_type: "hidden",
  price: null,
  price_min: null,
  price_max: null,
};

const report = {
  id: "33333333-3333-4333-8333-333333333333",
  reporter_id: user.user_id,
  listing_id: listing.id,
  reported_user_id: user.user_id,
  reason: "Spam",
  details: "Repeated messages",
  status: "open",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
} as AdminReport;

const destructiveWorkspace: AdminWorkspaceData = {
  ...workspace,
  users: [user],
  listings: [listing],
  reports: [report],
};

function renderItemsDashboard(
  overrides: Partial<AdminWorkspaceData> = {},
  props: Partial<ComponentProps<typeof AdminDashboard>> = {},
) {
  return render(
    <AdminDashboard
      tab="items"
      loadWorkspace={vi.fn().mockResolvedValue({ ...workspace, ...overrides })}
      {...props}
    />
  );
}

describe("AdminDashboard", () => {
  it("limits students by program analytics to the five most common programs", () => {
    const programCounts = [
      ["BSIT", 6],
      ["BSBA", 5],
      ["BSA", 4],
      ["BSEd", 3],
      ["BSHM", 2],
      ["BSN", 1],
    ] as const;
    const users = programCounts.flatMap(([program, count]) =>
      Array.from({ length: count }, (_, index) => ({
        ...user,
        user_id: `${program}-${index}`,
        program,
      })),
    );

    expect(buildAdminAnalytics(users, [], [], []).studentsByProgram).toEqual([
      { label: "BSIT", count: 6 },
      { label: "BSBA", count: 5 },
      { label: "BSA", count: 4 },
      { label: "BSEd", count: 3 },
      { label: "BSHM", count: 2 },
    ]);
  });

  it("renders the legacy dashboard sections", async () => {
    render(
      <AdminDashboard loadWorkspace={vi.fn().mockResolvedValue(workspace)} />,
    );

    expect(
      await screen.findByRole("heading", { name: "Admin dashboard" }),
    ).toBeVisible();
    expect(
      await screen.findByRole("heading", { name: "User analytics" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Marketplace analytics" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Pricing analytics" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Transaction analytics" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Trends & reports" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("heading", { name: "Academic analytics" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: "Users by year level chart showing users by year level",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("img", {
        name: "Students by program chart showing students by program",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("img", {
        name: "Items by status chart showing listings by status",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("img", {
        name: "Items by price range chart showing listings by price range",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("img", {
        name: "Listing trends over time chart showing listings by month",
      }),
    ).toBeVisible();
  });

  it("renders accessible summaries for populated chart variants", async () => {
    const populatedWorkspace: AdminWorkspaceData = {
      ...workspace,
      analytics: {
        ...emptyAnalytics,
        usersByYear: [{ label: "1st Year", count: 3 }],
        studentsByProgram: [{ label: "BSIT", count: 3 }],
        listingsByCategory: [
          { label: "Books & School Supplies", count: 2 },
          { label: "Electronics", count: 1 },
        ],
        listingsByStatus: [
          { label: "available", count: 2 },
          { label: "sold", count: 1 },
        ],
        listingsByCondition: [{ label: "New", count: 2 }],
        listingsByPriceRange: [
          { label: "Under ₱500", count: 1 },
          { label: "₱500–₱1,499", count: 2 },
          { label: "₱1,500–₱2,999", count: 2 },
          { label: "₱3,000+", count: 0 },
          { label: "Price hidden", count: 1 },
        ],
        listingsByPriceType: [{ label: "single", count: 1 }],
        transactionsByStatus: [{ label: "completed", count: 1 }],
        reportsByReason: [
          { label: "Spam", count: 2 },
          { label: "Misleading listing", count: 1 },
        ],
        listingsByMonth: [{ label: "2026-08", count: 2 }],
      },
    };

    render(
      <AdminDashboard
        loadWorkspace={vi.fn().mockResolvedValue(populatedWorkspace)}
      />,
    );

    expect(
      await screen.findByRole("img", {
        name: "Items by status chart showing listings by status",
      }),
    ).toHaveTextContent("Available: 2");
    expect(
      screen.getByRole("img", {
        name: "Price type distribution chart showing listings by price type",
      }),
    ).toHaveTextContent("One price: 1");
    expect(
      screen.getByRole("img", {
        name: "Transaction status chart showing transactions by transaction status",
      }),
    ).toHaveTextContent("Completed: 1");
    expect(
      screen.getByRole("img", {
        name: "Listing trends over time chart showing listings by month",
      }),
    ).toHaveTextContent("Aug 2026: 2");

    const itemTypeChart = screen.getByRole("img", {
      name: "Items by type chart showing listings by item type",
    });
    const horizontalRows = itemTypeChart.querySelectorAll(".admin-horizontal-bar-row");

    expect(horizontalRows).toHaveLength(2);
    expect(itemTypeChart.querySelector(".admin-horizontal-bar-label")).toHaveTextContent(
      "Books & School Supplies",
    );
    expect(itemTypeChart.querySelector(".admin-horizontal-bar-value")).not.toBeInTheDocument();
    expect(itemTypeChart.querySelector(".admin-chart-bar-interaction")).toHaveAttribute(
      "aria-label",
      "Books & School Supplies: 2",
    );
    expect(itemTypeChart.querySelector(".admin-chart-bar-tooltip")).toHaveTextContent(
      "Books & School Supplies2",
    );
    expect(itemTypeChart.querySelectorAll("[data-chart-color]")).toHaveLength(2);
    expect(horizontalRows[0]?.querySelector(".admin-horizontal-bar-fill")).toHaveStyle({
      width: "100%",
    });

    const yearChart = screen.getByRole("img", {
      name: "Users by year level chart showing users by year level",
    });

    expect(yearChart.querySelector(".admin-column-bars")).toBeInTheDocument();
    expect(yearChart.querySelector(".admin-column-bar-label")).toHaveTextContent("1st Year");
    expect(yearChart.querySelector(".admin-column-bar-value")).not.toBeInTheDocument();

    const priceRangeChart = screen.getByRole("img", {
      name: "Items by price range chart showing listings by price range",
    });
    const columnFills = priceRangeChart.querySelectorAll(".admin-column-bar-fill");

    expect(columnFills).toHaveLength(5);
    expect(priceRangeChart.querySelector(".admin-column-bar-plot")).toBeInTheDocument();
    expect(columnFills[0]).toHaveStyle({ height: "50%" });
    expect(columnFills[1]).toHaveStyle({ height: "100%" });
    expect(priceRangeChart.querySelector(".admin-column-bar-value")).not.toBeInTheDocument();
    expect(priceRangeChart.querySelector(".admin-chart-bar-interaction")).toHaveAttribute(
      "aria-label",
      "Under ₱500: 1",
    );
  });

  it.each([
    ["users", "User management"],
    ["items", "Post & item management"],
    ["transactions", "Transaction monitoring"],
    ["reports", "Reports & violations center"],
  ] as const)("renders the legacy %s admin tab", async (tab, heading) => {
    render(
      <AdminDashboard
        tab={tab}
        loadWorkspace={vi.fn().mockResolvedValue(workspace)}
      />,
    );

    expect(await screen.findByRole("heading", { name: heading })).toBeVisible();
  });

  it("opens the selected listing preview without running an admin mutation", async () => {
    const setListingFlags = vi.fn().mockResolvedValue({ success: true });
    const deleteListing = vi.fn().mockResolvedValue({ success: true });

    renderItemsDashboard(
      { listings: [listing] },
      { setListingFlags, deleteListing },
    );

    fireEvent.click(await screen.findByRole("button", { name: "View listing" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toBeVisible();
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleName(listing.title);
    expect(dialog).toHaveAccessibleDescription("Listing preview");
    expect(screen.getByRole("heading", { name: listing.title })).toBeVisible();
    expect(within(dialog).getByText(listing.description)).toBeVisible();
    expect(within(dialog).getByText(listing.category)).toBeVisible();
    expect(within(dialog).getByText(listing.condition)).toBeVisible();
    expect(within(dialog).getByText(/Meet-up place:/i).parentElement).toHaveTextContent(
      listing.meeting_place,
    );
    expect(within(dialog).getByText(/Status/i).parentElement).toHaveTextContent("available");
    expect(within(dialog).queryByRole("button", { name: "Purchase" })).not.toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Message seller" }),
    ).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
    expect(setListingFlags).not.toHaveBeenCalled();
    expect(deleteListing).not.toHaveBeenCalled();
  });

  it("keeps hidden listing prices hidden in the preview", async () => {
    renderItemsDashboard({ listings: [hiddenPriceListing] });

    fireEvent.click(await screen.findByRole("button", { name: "View listing" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Price hidden");
    expect(dialog).not.toHaveTextContent("500");
  });

  it("shows listing photos in the preview gallery", async () => {
    const photoListing = {
      ...listing,
      photos: [
        "https://cdn.example.test/book-front.png",
        "https://cdn.example.test/book-back.png",
      ],
    } as AdminListing;
    renderItemsDashboard({ listings: [photoListing] });

    fireEvent.click(await screen.findByRole("button", { name: "View listing" }));

    expect(await screen.findByRole("img", { name: "Calculus book photo 1" })).toHaveAttribute(
      "src",
      "https://cdn.example.test/book-front.png",
    );
    expect(screen.getByRole("button", { name: "Show photo 2" })).toBeVisible();
  });

  it("resolves storage photo paths through signed URLs", async () => {
    const photoListing = { ...listing, photos: ["private/book-front.png"] } as AdminListing;
    supabaseMocks.invoke.mockResolvedValue({
      data: { "private/book-front.png": "https://signed.example.test/book-front.png" },
      error: null,
    });
    renderItemsDashboard({ listings: [photoListing] });

    fireEvent.click(await screen.findByRole("button", { name: "View listing" }));

    expect(await screen.findByRole("img", { name: "Calculus book photo 1" })).toHaveAttribute(
      "src",
      "https://signed.example.test/book-front.png",
    );
    expect(supabaseMocks.invoke).toHaveBeenCalledWith("storage-signed-urls", {
      method: "POST",
      body: { paths: ["private/book-front.png"] },
    });
  });

  it("closes the listing preview from its close control", async () => {
    renderItemsDashboard({ listings: [listing] });
    fireEvent.click(await screen.findByRole("button", { name: "View listing" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(listing.title);
    fireEvent.click(screen.getByRole("button", { name: "Close listing preview" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("closes the listing preview with Escape", async () => {
    renderItemsDashboard({ listings: [listing] });
    fireEvent.click(await screen.findByRole("button", { name: "View listing" }));
    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("closes the listing preview when the backdrop is dismissed", async () => {
    renderItemsDashboard({ listings: [listing] });
    fireEvent.click(await screen.findByRole("button", { name: "View listing" }));
    await screen.findByRole("dialog");
    const overlay = document.querySelector(".fixed.inset-0.z-50") as HTMLElement;
    fireEvent.pointerDown(overlay);

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("does not embed a separate listing document in the preview", async () => {
    renderItemsDashboard({ listings: [listing] });
    fireEvent.click(await screen.findByRole("button", { name: "View listing" }));
    await screen.findByRole("dialog");

    expect(screen.queryByTitle(/listing/i)).not.toBeInTheDocument();
    expect(document.querySelector("iframe")).not.toBeInTheDocument();
  });

  it("requires confirmation before warning a user", async () => {
    const warnUser = vi.fn().mockResolvedValue({ warningCount: 1 });
    render(
      <AdminDashboard
        tab="users"
        loadWorkspace={vi.fn().mockResolvedValue(destructiveWorkspace)}
        warnUser={warnUser}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Warn" }));

    expect(screen.getByRole("alertdialog")).toHaveTextContent("Are you sure?");
    expect(warnUser).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Warn user" }));
    await waitFor(() => expect(warnUser).toHaveBeenCalledTimes(1));
  });

  it("requires confirmation before restricting a user", async () => {
    const setAccountStatus = vi.fn().mockResolvedValue({ success: true });
    render(
      <AdminDashboard
        tab="users"
        loadWorkspace={vi.fn().mockResolvedValue(destructiveWorkspace)}
        setAccountStatus={setAccountStatus}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Restrict" }));

    expect(screen.getByRole("alertdialog")).toHaveTextContent("cannot purchase");
    expect(setAccountStatus).not.toHaveBeenCalled();
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Restrict",
        exact: true,
      }),
    );
    await waitFor(() => expect(setAccountStatus).toHaveBeenCalledTimes(1));
  });

  it("requires confirmation before banning a user", async () => {
    const setAccountStatus = vi.fn().mockResolvedValue({ success: true });
    render(
      <AdminDashboard
        tab="users"
        loadWorkspace={vi.fn().mockResolvedValue(destructiveWorkspace)}
        setAccountStatus={setAccountStatus}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Ban" }));

    expect(screen.getByRole("alertdialog")).toHaveTextContent("Are you sure?");
    expect(setAccountStatus).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ban user" }));
    await waitFor(() => expect(setAccountStatus).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(toastMock.success).toHaveBeenCalledWith("User banned successfully."));
  });

  it("shows unban for a banned user", async () => {
    const setAccountStatus = vi.fn().mockResolvedValue({ success: true });
    render(
      <AdminDashboard
        tab="users"
        loadWorkspace={vi.fn().mockResolvedValue({
          ...destructiveWorkspace,
          users: [{ ...user, status: "banned", is_banned: true }],
        })}
        setAccountStatus={setAccountStatus}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Unban" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("They will be able to use CamFlea again.");
    fireEvent.click(screen.getByRole("button", { name: "Unban user" }));

    await waitFor(() => expect(setAccountStatus).toHaveBeenCalledWith({
      userId: user.user_id,
      status: "active",
      reason: "Unbanned by administrator",
      restrictionExpiresAt: null,
    }));
    await waitFor(() => expect(toastMock.success).toHaveBeenCalledWith("User unbanned successfully."));
  });

  it("requires confirmation before removing a listing", async () => {
    const deleteListing = vi.fn().mockResolvedValue({ success: true });
    render(
      <AdminDashboard
        tab="items"
        loadWorkspace={vi.fn().mockResolvedValue(destructiveWorkspace)}
        deleteListing={deleteListing}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Remove" }));

    expect(screen.getByRole("alertdialog")).toHaveTextContent("Are you sure?");
    expect(deleteListing).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Remove listing" }));
    await waitFor(() => expect(deleteListing).toHaveBeenCalledTimes(1));
  });

  it("requires confirmation before dismissing a report", async () => {
    const reviewReport = vi.fn().mockResolvedValue({ id: report.id });
    render(
      <AdminDashboard
        tab="reports"
        loadWorkspace={vi.fn().mockResolvedValue(destructiveWorkspace)}
        reviewReport={reviewReport}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Dismiss" }));

    expect(screen.getByRole("alertdialog")).toHaveTextContent("Are you sure?");
    expect(reviewReport).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss report" }));
    await waitFor(() => expect(reviewReport).toHaveBeenCalledTimes(1));
  });

  it("shows seller attribution, price, and flag filters in item management", async () => {
    const pinnedListing: AdminListing = {
      ...listing,
      is_pinned: true,
      is_verified: true,
    };
    const otherListing: AdminListing = {
      ...hiddenPriceListing,
      is_pinned: false,
      is_verified: false,
    };
    renderItemsDashboard({
      users: [user],
      listings: [pinnedListing, otherListing],
    });

    expect(await screen.findByText("Calculus book")).toBeVisible();
    expect(screen.getAllByText(/Student Example/)[0]).toBeVisible();

    fireEvent.change(screen.getByRole("combobox", { name: "Filter items by moderation flags" }), {
      target: { value: "pinned" },
    });

    expect(screen.getByText("Calculus book")).toBeVisible();
    expect(screen.queryByText("Campus jacket")).not.toBeInTheDocument();
  });

  it("shows report targets and opens the reported listing preview", async () => {
    render(
      <AdminDashboard
        tab="reports"
        loadWorkspace={vi.fn().mockResolvedValue(destructiveWorkspace)}
      />,
    );

    expect(await screen.findByText("Calculus book")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Preview listing" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveAccessibleName(listing.title);
  });

  it("renders dashboard triage strip links and analytics bar counts", async () => {
    const analyticsWorkspace: AdminWorkspaceData = {
      ...workspace,
      analytics: {
        ...emptyAnalytics,
        listingsByCategory: [
          { label: "Books & School Supplies", count: 3, share: 100 },
        ],
      },
    };
    const { container } = render(
      <AdminDashboard
        tab="dashboard"
        loadWorkspace={vi.fn().mockResolvedValue(analyticsWorkspace)}
      />,
    );

    const reportsLink = await screen.findByRole("link", { name: /Reports queue/i });
    expect(reportsLink).toHaveAttribute("href", "/admin/reports");
    expect(screen.getByRole("link", { name: /Account moderation/i })).toHaveAttribute(
      "href",
      "/admin/users",
    );
    expect(screen.getByRole("link", { name: /Listing inventory/i })).toHaveAttribute(
      "href",
      "/admin/items",
    );
    expect(screen.getByRole("link", { name: /Active hand-offs/i })).toHaveAttribute(
      "href",
      "/admin/transactions",
    );
    expect(container.querySelector(".admin-triage-strip")).not.toBeNull();
    expect(container.querySelector(".admin-horizontal-bar-count")).toHaveTextContent("3");
  });

  it("wraps transaction and report filters in the unified admin toolbar", async () => {
    const txView = render(
      <AdminDashboard
        tab="transactions"
        loadWorkspace={vi.fn().mockResolvedValue(workspace)}
      />,
    );
    expect(
      await txView.findByRole("heading", { name: "Transaction monitoring" }),
    ).toBeVisible();
    expect(txView.container.querySelector(".admin-toolbar")).not.toBeNull();

    const reportView = render(
      <AdminDashboard
        tab="reports"
        loadWorkspace={vi.fn().mockResolvedValue(workspace)}
      />,
    );
    expect(
      await reportView.findByRole("heading", { name: "Reports & violations center" }),
    ).toBeVisible();
    expect(reportView.container.querySelector(".admin-toolbar")).not.toBeNull();
  });

  it("paginates transaction monitoring to 10 rows per page and resets on filter changes", async () => {
    const pagedTransactions: AdminTransaction[] = Array.from({ length: 12 }, (_, index) => {
      const day = String(20 - index).padStart(2, "0");
      return {
        id: `tx-${String(index + 1).padStart(2, "0")}-0000-0000-000000000000`,
        buyer_id: user.user_id,
        seller_id: user.user_id,
        listing_id: `missing-listing-${index + 1}`,
        listing_title_snapshot: `TX Item ${index + 1}`,
        price_type_snapshot: "single",
        price_snapshot: 100 + index,
        price_min_snapshot: null,
        price_max_snapshot: null,
        status: "pending",
        cancellation_reason: null,
        created_at: `2026-01-${day}T12:00:00Z`,
        updated_at: `2026-01-${day}T12:00:00Z`,
      };
    });

    render(
      <AdminDashboard
        tab="transactions"
        loadWorkspace={vi.fn().mockResolvedValue({
          ...workspace,
          users: [user],
          transactions: pagedTransactions,
        })}
      />,
    );

    const paginationNav = await screen.findByRole("navigation", {
      name: "Transaction monitoring pagination",
    });
    expect(paginationNav).toHaveTextContent("Showing 1–10 of 12");
    expect(screen.getByText("TX Item 1")).toBeVisible();
    expect(screen.getByText("TX Item 10")).toBeVisible();
    expect(screen.queryByText("TX Item 11")).not.toBeInTheDocument();

    fireEvent.click(within(paginationNav).getByRole("button", { name: /Next/i }));
    expect(paginationNav).toHaveTextContent("Showing 11–12 of 12");
    expect(screen.getByText("TX Item 11")).toBeVisible();
    expect(screen.getByText("TX Item 12")).toBeVisible();
    expect(screen.queryByText("TX Item 1")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search transactions"), {
      target: { value: "TX Item 12" },
    });
    expect(screen.getByText("TX Item 12")).toBeVisible();
    expect(
      screen.queryByRole("navigation", { name: "Transaction monitoring pagination" }),
    ).not.toBeInTheDocument();
  });

  it("paginates reports and violations center to 10 cards per page", async () => {
    const pagedReports: AdminReport[] = Array.from({ length: 12 }, (_, index) => ({
      ...report,
      id: `report-${index + 1}`,
      reason: `Violation ${String(index + 1).padStart(2, "0")}`,
      details: `Report details ${index + 1}`,
      listing_id: null,
    }));

    render(
      <AdminDashboard
        tab="reports"
        loadWorkspace={vi.fn().mockResolvedValue({
          ...workspace,
          users: [user],
          reports: pagedReports,
        })}
      />,
    );

    const paginationNav = await screen.findByRole("navigation", {
      name: "Reports & violations center pagination",
    });
    expect(paginationNav).toHaveTextContent("Showing 1–10 of 12");
    expect(screen.getByText("Violation 01")).toBeVisible();
    expect(screen.getByText("Violation 10")).toBeVisible();
    expect(screen.queryByText("Violation 11")).not.toBeInTheDocument();

    fireEvent.click(within(paginationNav).getByRole("button", { name: "Page 2" }));
    expect(paginationNav).toHaveTextContent("Showing 11–12 of 12");
    expect(screen.getByText("Violation 11")).toBeVisible();
    expect(screen.getByText("Violation 12")).toBeVisible();
    expect(screen.queryByText("Violation 01")).not.toBeInTheDocument();

    fireEvent.click(within(paginationNav).getByRole("button", { name: /Previous/i }));
    expect(paginationNav).toHaveTextContent("Showing 1–10 of 12");
    expect(screen.getByText("Violation 01")).toBeVisible();
  });
});

describe("buildAdminAnalytics", () => {
  it("keeps ordinal and time distributions in semantic order", () => {
    const analyticsListings = [
      {
        ...listing,
        id: "listing-1",
        condition: "Fair",
        price: 3500,
        created_at: "2026-10-01T00:00:00Z",
      },
      {
        ...listing,
        id: "listing-2",
        condition: "New",
        price: 300,
        created_at: "2026-08-01T00:00:00Z",
      },
      {
        ...listing,
        id: "listing-3",
        condition: "Good",
        price: 500,
        created_at: "2026-10-02T00:00:00Z",
      },
      {
        ...listing,
        id: "listing-4",
        condition: "Good",
        price: 700,
        created_at: "2026-10-03T00:00:00Z",
      },
    ] as AdminListing[];
    const analytics = buildAdminAnalytics(
      [
        { ...user, year_level: "4th Year" },
        {
          ...user,
          user_id: "44444444-4444-4444-8444-444444444444",
          year_level: "4th Year",
        },
        {
          ...user,
          user_id: "55555555-5555-4555-8555-555555555555",
          year_level: "1st Year",
        },
      ],
      analyticsListings,
      [],
      [],
    );

    expect(analytics.usersByYear.map((value) => value.label)).toEqual([
      "1st Year",
      "4th Year",
    ]);
    expect(analytics.listingsByCondition.map((value) => value.label)).toEqual([
      "New",
      "Good",
      "Fair",
    ]);
    expect(analytics.listingsByPriceRange.map((value) => value.label)).toEqual([
      "Under ₱500",
      "₱500–₱1,499",
      "₱3,000+",
    ]);
    expect(analytics.listingsByMonth.map((value) => value.label)).toEqual([
      "2026-08",
      "2026-10",
    ]);
  });
});
