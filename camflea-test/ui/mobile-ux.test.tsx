import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryHistory, createRouter, RouterContextProvider } from "@tanstack/react-router";
import { describe, expect, it, vi } from "vitest";

import { MarketplaceDataProvider } from "@/app/marketplace-data/marketplace-data-context";
import { NavBar } from "@/widgets/app-shell/ui/nav-bar";
import { AdminApiDocs } from "@/features/admin-api-docs/admin-api-docs";
import { TransactionMonitoring } from "@/features/admin/transactions/admin-transactions";
import { AuthPage } from "@/pages/auth";
import { BrowsePage } from "@/features/browse/catalog/browse-page";
import { MediaUploader } from "@/features/listings/media-uploader";
import { MessageThread } from "@/widgets/chat-panel";
import { renderErrorPage } from "@/lib/error-page";
import { routeTree } from "@/routeTree.gen";

function withRouter(element: React.ReactElement, path = "/") {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  return render(<RouterContextProvider router={router}>{element}</RouterContextProvider>);
}

describe("Mobile UX contracts", () => {
  it("enables viewport-fit=cover and interactive-widget resizing", () => {
    const rootRoute = readFileSync(
      resolve(process.cwd(), "src/routes/__root.tsx"),
      "utf8",
    );
    expect(rootRoute).toContain("viewport-fit=cover");
    expect(rootRoute).toContain("interactive-widget=resizes-content");
    expect(renderErrorPage()).toContain("viewport-fit=cover");
  });

  it("opens the mobile navigation menu drawer with full labels and staff access", async () => {
    withRouter(<NavBar user={{ firstName: "Ari" }} unreadCount={4} isStaff />, "/browse");

    fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));
    const drawer = await screen.findByRole("dialog");

    expect(within(drawer).getByText("CamFlea menu")).toBeInTheDocument();
    expect(within(drawer).getByRole("link", { name: "Profile" })).toBeInTheDocument();
    expect(within(drawer).getByRole("link", { name: "Admin" })).toBeInTheDocument();
    expect(within(drawer).getByRole("button", { name: "Log out" })).toBeInTheDocument();
  });

  it("renders dismissible active filter chips and retries failed loads without reloading", async () => {
    const loadListings = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({
        listings: [
          {
            id: "item-1",
            title: "Drawing tablet",
            description: "Works well",
            category: "Electronics",
            condition: "Good",
            meeting_place: "Library",
            price_type: "single",
            price: 900,
            price_min: null,
            price_max: null,
            photos: [],
            seller_id: "seller-1",
            status: "available",
            created_at: "2026-11-10T00:00:00.000Z",
            updated_at: "2026-11-10T00:00:00.000Z",
          },
        ],
        sellers: { "seller-1": { name: "Mina Student", school: "Main" } },
      });

    withRouter(<BrowsePage loadListings={loadListings} />, "/browse");

    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("link", { name: /Drawing tablet/i })).toBeInTheDocument();
    expect(loadListings).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole("button", { name: /Show filters/i }));
    fireEvent.change(screen.getByLabelText("Condition"), { target: { value: "Good" } });

    const chipGroup = screen.getByLabelText("Active filters");
    const chip = within(chipGroup).getByRole("button", { name: /Good/i });
    fireEvent.click(chip);
    await waitFor(() => expect(screen.queryByLabelText("Active filters")).not.toBeInTheDocument());
  });

  it("provides a camera capture input and cover promotion in MediaUploader", () => {
    const onChange = vi.fn();
    render(
      <MediaUploader
        photos={["https://example.com/a.jpg", "https://example.com/b.jpg"]}
        onChange={onChange}
      />,
    );

    const cameraInput = screen.getByLabelText("Take a listing photo");
    expect(cameraInput).toHaveAttribute("capture", "environment");

    fireEvent.click(screen.getByRole("button", { name: "Set photo 2 as cover" }));
    expect(onChange).toHaveBeenCalledWith([
      "https://example.com/b.jpg",
      "https://example.com/a.jpg",
    ]);
  });

  it("uses a dialog instead of window.prompt for password resets", async () => {
    const promptSpy = vi.spyOn(window, "prompt");
    const queryClient = new QueryClient();
    const router = createRouter({
      routeTree,
      context: { queryClient },
      history: createMemoryHistory({ initialEntries: ["/auth"] }),
    });
    render(
      <QueryClientProvider client={queryClient}>
        <MarketplaceDataProvider>
          <RouterContextProvider router={router}>
            <AuthPage
              screen={{
                data: null,
                loading: false,
                loadData: vi.fn().mockResolvedValue(undefined),
                navigate: vi.fn(),
                navigateAfterAuth: vi.fn().mockResolvedValue(undefined),
                onSignOut: vi.fn(),
                mfaChallengeId: null,
                setMfaChallengeId: vi.fn(),
              }}
            />
          </RouterContextProvider>
        </MarketplaceDataProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Account email")).toHaveAttribute("type", "email");
    expect(promptSpy).not.toHaveBeenCalled();
    promptSpy.mockRestore();
  });

  it("attaches data-label attributes to single-DOM admin table cells", () => {
    render(
      <TransactionMonitoring
        transactions={[
          {
            id: "tx-1234567890",
            listing_id: "l-1",
            buyer_id: "b-1",
            seller_id: "s-1",
            status: "completed",
            price_type_snapshot: "single",
            price_snapshot: 450,
            price_min_snapshot: null,
            price_max_snapshot: null,
            listing_title_snapshot: "Lab coat",
            cancellation_reason: null,
            created_at: "2026-11-10T00:00:00.000Z",
            updated_at: "2026-11-11T00:00:00.000Z",
          },
        ]}
        users={[
          {
            user_id: "b-1",
            first_name: "Bea",
            last_name: "Buyer",
          } as never,
          {
            user_id: "s-1",
            first_name: "Sam",
            last_name: "Seller",
          } as never,
        ]}
        listings={[{ id: "l-1", title: "Lab coat" } as never]}
      />,
    );

    const itemCell = screen.getByText("Lab coat").closest("td");
    expect(itemCell).toHaveAttribute("data-label", "Item");

    const { container } = render(<AdminApiDocs />);
    const staffReports = screen.getByRole("button", { name: /GET \/functions\/v1\/staff-reports/i });
    fireEvent.click(staffReports);
    const paramCells = container.querySelectorAll(".swagger-table td");
    expect(paramCells.length).toBeGreaterThan(0);
    for (const cell of paramCells) {
      expect(cell).toHaveAttribute("data-label");
    }
  });

  it("closes MessageThread photo lightbox with Escape and offers camera capture", () => {
    render(
      <MessageThread
        participantName="Alex"
        currentUserId="me"
        onSend={vi.fn().mockResolvedValue(undefined)}
        messages={[
          {
            id: "m-1",
            sender_id: "alex",
            recipient_id: "me",
            listing_id: null,
            body: "Here is a photo",
            attachments: ["https://example.com/item.jpg"],
            is_read: true,
            created_at: "2026-11-10T00:00:00.000Z",
          },
        ]}
      />,
    );

    expect(screen.getByLabelText("Take photo")).toHaveAttribute("capture", "environment");
    fireEvent.click(screen.getByRole("button", { name: "Open message photo" }));
    expect(screen.getByRole("dialog", { name: "Message photo" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Message photo" })).not.toBeInTheDocument();
  });
});
