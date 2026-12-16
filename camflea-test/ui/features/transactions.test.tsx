import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router";
import { describe, expect, it, vi } from "vitest";
import { TransactionList } from "@/features/transactions/transaction-list";
import type { Listing, Profile, Transaction } from "@/lib/camflea-api";
import { routeTree } from "@/routeTree.gen";

function renderWithRouter(ui: React.ReactElement) {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: ["/transactions"] }),
  });
  return render(
    <RouterContextProvider router={router}>{ui}</RouterContextProvider>,
  );
}

const listing: Listing = {
  id: "l-1",
  title: "Linear Algebra Notes",
  description: "Clean notes",
  category: "Books & School Supplies",
  condition: "Like new",
  meeting_place: "Library",
  price_type: "single",
  price: 150,
  price_min: null,
  price_max: null,
  photos: [],
  seller_id: "seller-1",
  status: "available",
  created_at: "2026-11-20T00:00:00.000Z",
  updated_at: "2026-11-20T00:00:00.000Z",
};

const profiles: Record<string, Profile> = {
  "seller-1": {
    user_id: "seller-1",
    first_name: "Ari",
    last_name: "Cruz",
    school: "CamFlea University",
    program: "CCS",
    year_level: "3rd year",
    profile_image: null,
    bio: null,
    is_banned: false,
    created_at: "2026-11-01T00:00:00.000Z",
    updated_at: "2026-11-01T00:00:00.000Z",
  },
};

describe("TransactionList", () => {
  it("renders status pills, buyer actions, and feedback drawer cleanly", () => {
    const onAction = vi.fn();
    const entries: Transaction[] = [
      {
        id: "tx-1",
        listing_id: "l-1",
        buyer_id: "buyer-1",
        seller_id: "seller-1",
        status: "cart",
        reviewed: false,
        created_at: "2026-11-24T00:00:00.000Z",
        updated_at: "2026-11-24T00:00:00.000Z",
      },
      {
        id: "tx-2",
        listing_id: "l-1",
        buyer_id: "buyer-1",
        seller_id: "seller-1",
        status: "completed",
        reviewed: false,
        created_at: "2026-11-22T00:00:00.000Z",
        updated_at: "2026-11-22T00:00:00.000Z",
      },
    ];

    renderWithRouter(
      <TransactionList
        entries={entries}
        listings={[listing]}
        profiles={profiles}
        currentUser="buyer-1"
        onAction={onAction}
        busy={false}
      />,
    );

    expect(screen.getByText("cart")).toBeInTheDocument();
    expect(screen.getByText("completed")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Request to buy" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Request to buy" }));
    expect(onAction).toHaveBeenCalledWith(entries[0], "request");

    fireEvent.click(screen.getByText("Leave feedback"));
    expect(
      screen.getByRole("button", { name: "Submit feedback" }),
    ).toBeInTheDocument();
  });

  it("renders an empty state when no transactions exist", () => {
    renderWithRouter(
      <TransactionList
        entries={[]}
        listings={[]}
        profiles={{}}
        currentUser="buyer-1"
        onAction={vi.fn()}
        busy={false}
      />,
    );
    expect(
      screen.getByText("No transactions in this section."),
    ).toBeInTheDocument();
  });
});
